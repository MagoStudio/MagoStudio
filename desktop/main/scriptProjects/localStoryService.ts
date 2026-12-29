/* oxlint-disable eslint/no-magic-numbers -- supported render dimensions, stride, and story durations */
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";

import { z } from "zod";

import type {
  LocalStoryRequest,
  LocalScriptCastInput,
  LocalScriptShotsInput,
  LocalScriptSheetsInput,
  LocalScriptCutExportInput
} from "../../shared/contracts";
import type { LocalStoryFeedback } from "../../shared/localStoryFeedback";
import { FREE_STORY_IMAGE_MODEL } from "../../shared/sheetRenderModels";
import { localStoryPrompts } from "../../shared/storyPrompts.generated";

import { fingerprint } from "./renderSpec";
import { designMasterToken } from "./sheets/designMasterToken";
import { MAX_SHEET_REFERENCES } from "./sheets/planSheetRun";
import { chat } from "./stories/chat";
import { rules, chatRules } from "./stories/contracts.generated";
import {
  frame,
  keptPercent,
  overrides,
  optional,
  storyAspect,
  verticalStory
} from "./stories/model";
import {
  summary,
  storySource,
  matchImages,
  pickStyleImages,
  type Summary
} from "./stories/summary";
import { isScript } from "./stories/validate";
import { writeScript } from "./stories/writer";
import {
  StoryEditError,
  Reminder,
  storyEditContext,
  storyChangeCards,
  storyShownCards,
  visibleStoryShots,
  type StoryAction,
  type StoryEditResult
} from "./storyEdits";

const CHAT_HISTORY_MESSAGES = 40;

type Row = Record<string, unknown>;
type Stage = "story" | "script" | "cast" | "images" | "scenes" | "export";
type Status =
  | "running"
  | "awaiting_go_ahead"
  | "awaiting_approval"
  | "done"
  | "failed"
  | "paused";
type ChatChange = Awaited<ReturnType<typeof chat>>;
type PendingEdit = {
  duringFailure?: boolean;
  instruction: string;
  messageId?: string;
  after?: z.infer<typeof Reminder>["after"];
  scenes?: string[];
};
type Start = Extract<LocalStoryRequest, { action: "start" }>;
type Story = {
  id: string;
  prompt: string;
  mode: Start["mode"];
  imageModel: string;
  settings: Row;
  prompts: Start["prompts"];
  length: number;
  status: Status;
  stage: Stage;
  error?: string;
  hold?: "failed" | "paused";
  child?: string;
  script?: string;
  source?: string;
  outline?: Summary;
  warnings?: string[];
  arc?: Row;
  arcs?: Row[];
  sceneErrors?: Record<string, string>;
  beats?: string[];
  casting?: Row;
  versions: Row[];
  messages: Row[];
  images: Row[];
  exports: Row[];
  edit?: string; // Pending turn saved by an earlier release.
  queue?: PendingEdit[];
  stop?: "awaiting_go_ahead" | "awaiting_approval" | "done";
  imageTokens?: string[];
  restoredScenes?: string[];
  restoredSceneInputs?: Record<string, string>;
  reroll?: string[];
  restoredImages?: string[];
};
const beforeVideoApproval = (s: Story) =>
  s.mode === "manual" &&
  !s.exports.length &&
  (["story", "script", "cast", "images"].includes(s.stage) ||
    s.stop === "awaiting_approval" ||
    s.status === "awaiting_approval");
const rows = (value: unknown): Row[] =>
  Array.isArray(value)
    ? value.filter((item) => item && typeof item === "object")
    : [];
const includeDesignVariants = (
  pictures: Set<string>,
  keys: Row[],
  restored: Set<string>
) => {
  for (const key of keys) {
    const master = designMasterToken(key);
    const token = String(key.token);
    if (
      master &&
      (pictures.has(master) || restored.has(master)) &&
      key.enabled !== false &&
      !key.story_keep &&
      !restored.has(token)
    )
      pictures.add(token);
  }
};

// Restoring an older take intentionally overrides the current prompt. Keep
// that choice until the Scene itself or one of its render inputs changes.
const unpinnedScenes = (story: Story, state: Row) => {
  const restored = new Set(story.restoredScenes);
  const inputs = (story.restoredSceneInputs ??= {});
  for (const shot of rows(state.shots)) {
    const id = String(shot.timeline_id);
    if (!restored.has(id)) continue;
    const value = fingerprint({
      visual_style: state.visual_style,
      references: shot.references,
      video_prompt: shot.video_prompt,
      duration_s: shot.duration_s,
      dialogue: shot.dialogue,
      prompt_rewrite: shot.prompt_rewrite,
      sequential: shot.sequential
    });
    if (inputs[id] && inputs[id] !== value) {
      restored.delete(id);
      delete inputs[id];
    } else inputs[id] = value;
  }
  story.restoredScenes = [...restored];
  return restored.size
    ? visibleStoryShots(state)
        .map((shot) => String(shot.timeline_id))
        .filter((id) => !restored.has(id))
    : undefined;
};
const now = () => new Date().toISOString();
const historyAnchor = (s: Story) => ({
  message_id: s.messages.at(-1)?.id ?? null,
  created_at: now()
});
const storyArcs = (s: Story) =>
  s.arcs?.length
    ? s.arcs
    : s.arc
      ? [{ arc: s.arc, message_id: null, created_at: null }]
      : [];
const chatPhase = (s: Story) => {
  if (s.stage === "story") return "story";
  if (s.stage === "cast" && s.child) return "casting";
  if (s.stage === "script" || s.stage === "cast") return "open";
  return "cast";
};
const attachment = (id: string) => ({
  asset_id: id,
  url: "mago-media://asset/" + id,
  thumbnail_url: "mago-media://thumbnail/" + id
});
const message = (
  role: "user" | "assistant",
  content: string,
  assetIds: string[] = []
) => ({
  id: randomUUID(),
  role,
  content,
  created_at: now(),
  status: "COMPLETED",
  attachments: assetIds.map(attachment)
});
const image = (id: string) => ({
  asset_id: id,
  caption: null,
  subject: "",
  job: null,
  by_user: false
});
const describeStylePicks = (
  attachedImages: Row[],
  styleImages: Row[],
  cast: Row[],
  styleImageIdsByToken: Map<string, string[]>
): LocalStoryFeedback => {
  const attachedImageNumber = (assetId: unknown) =>
    attachedImages.findIndex((entry) => entry.asset_id === assetId) + 1;
  const usedImageIds = new Set([...styleImageIdsByToken.values()].flat());
  const unusedImages = styleImages
    .filter((entry) => !usedImageIds.has(String(entry.asset_id)))
    .map((entry) => attachedImageNumber(entry.asset_id))
    .join(", ");
  return {
    code: unusedImages ? "stylePicksWithUnused" : "stylePicks",
    styleImageCount: styleImages.length,
    styleImagesPerPicture: MAX_SHEET_REFERENCES,
    picks: cast
      .map((member) => {
        const pickedNumbers = (
          styleImageIdsByToken.get(String(member.token)) ?? []
        ).map(attachedImageNumber);
        return `- ${String(member.name ?? member.token)}: ${pickedNumbers.join(", ")}`;
      })
      .join("\n"),
    ...(unusedImages && { unusedImages })
  };
};
const imageModels = [
  FREE_STORY_IMAGE_MODEL,
  "qwen_image_2512_local",
  "flux2_klein_4b_q8_local",
  "flux2_klein_9b_q8_local"
];
export function storySize(settings: Row): [number, number] {
  const [width, height] = storyAspect(settings).split(":").map(Number);
  const edge = settings.render_resolution === "720p" ? 720 : 480;
  const scale = edge / Math.min(width, height);
  return [
    Math.round((width * scale) / 16) * 16,
    Math.round((height * scale) / 16) * 16
  ];
}

class PausedStoryJob extends Error {}
class ScriptReplaced extends Error {}

export class LocalStoryService {
  private readonly active = new Map<string, Story>();
  private readonly writes = new Map<string, Promise<unknown>>();
  // Only short state changes share this lock. Model calls and renders never
  // hold it, so messages can be durably acknowledged during any child job.
  private serial<T>(id: string, task: () => Promise<T>): Promise<T> {
    const previous = this.writes.get(id) ?? Promise.resolve();
    const next = previous
      .catch(() => undefined)
      .then(task)
      .finally(() => {
        if (this.writes.get(id) === next) this.writes.delete(id);
      });
    this.writes.set(id, next);
    return next;
  }
  private save(s: Story) {
    return this.serial(s.id, () => this.projects.saveStory(s.id, s));
  }
  constructor(
    private readonly projects: {
      get(
        id: string
      ): Promise<{ origin?: string; name: string; settings?: unknown } | null>;
      listStories(): Promise<unknown[]>;
      saveStory(id: string, story: object, sheetModel?: string): Promise<void>;
    },
    private readonly scripts: {
      getSnapshot(
        id: string
      ): Promise<{ state: Row | null; cut: Row | null } | null>;
      getPlan(id: string): Promise<Row | null>;
      resumePlan(id: string): Promise<Row>;
      cancelPlan(id: string): Promise<Row>;
      cast(
        input: LocalScriptCastInput,
        storyCasting?: Row | null
      ): Promise<Row>;
      generateStorySheets(
        input: LocalScriptSheetsInput & { redrawUploads: string[] }
      ): Promise<Row>;
      generateStoryShots(input: LocalScriptShotsInput): Promise<Row>;
      exportCut(input: LocalScriptCutExportInput): Promise<Row>;
      commitStoryEdit(
        projectId: string,
        actions: StoryAction[],
        sceneIds: string[],
        nextStory: (result: StoryEditResult) => object
      ): Promise<void>;
      update(input: {
        projectId: string;
        operation: "edit-shot" | "edit-sheet" | "add-sheet-image";
        payload: Row;
      }): Promise<unknown>;
    },
    private readonly complete: (
      prompt: string,
      projectId: string
    ) => Promise<string>,
    private readonly describeImage?: (id: string) => Promise<string | null>
  ) {}
  private renderCloudSheets?: (planId: string) => void;
  // Reattach the renderer after a window reload, including plans which
  // already have submitted cloud clips and only need polling.
  attachCloudSheets(render: (planId: string) => void) {
    this.renderCloudSheets = render;
    for (const story of this.active.values())
      if (
        story.child &&
        story.stage === "images" &&
        story.imageModel === FREE_STORY_IMAGE_MODEL
      )
        render(story.child);
  }
  async request(input: LocalStoryRequest): Promise<unknown> {
    if (input.action === "list") return this.projects.listStories();
    if (input.action === "read" || input.action === "chat")
      return this.handle(input);
    return this.serial(input.projectId, () => this.handle(input));
  }
  private async handle(
    input: Exclude<LocalStoryRequest, { action: "list" }>
  ): Promise<unknown> {
    const id = input.projectId;
    const project = await this.projects.get(id);
    const settings = project?.settings as Row | undefined;
    if (project?.origin !== "local" || settings?.type !== "script_to_shots")
      throw Error("Local story project not found");
    const stored =
      this.active.get(id) ?? (settings.local_story as Story | undefined);
    if (input.action === "start") {
      if (stored || this.active.has(id)) throw Error("Story already started");
      if (!imageModels.includes(input.imageModel))
        throw Error("Choose an installed local image model");
      const length = 65;
      const story: Story = {
        id,
        prompt: input.prompt,
        mode: input.mode,
        settings: input.settings,
        prompts: overrides(input.prompts),
        imageModel: input.imageModel,
        length,
        stage:
          input.mode === "manual" && !isScript(input.prompt)
            ? "story"
            : "script",
        status: "running",
        versions: [],
        messages: [],
        images: input.assetIds.map(image),
        exports: []
      };
      await this.launch(story);
      return { project_id: id, plan_id: id };
    }
    if (!stored || stored.id !== id) throw Error("Story data not found");
    stored.prompts = overrides(stored.prompts);
    if (input.action === "chat") return stored.messages;
    if (input.action === "read") {
      if (stored.status === "running" && !this.active.has(id)) {
        stored.status = "paused";
        return this.view(stored, project.name, true);
      }
      return this.view(stored, project.name);
    }
    if (input.action === "message") {
      const turn = message("user", input.message, input.assetIds);
      const scenes = visibleStoryShots(
        (await this.scripts.getSnapshot(id))?.state ?? {}
      ).map((x) => String(x.timeline_id));
      if (!this.active.has(id)) {
        if (stored.status === "failed" || stored.status === "paused")
          stored.hold = stored.status;
        else if (stored.status === "running") stored.hold = "paused";
      }
      stored.messages.push(turn);
      stored.images.push(...input.assetIds.map(image));
      (stored.queue ??= []).push({
        instruction: input.message,
        messageId: turn.id,
        duringFailure: stored.hold ? true : undefined,
        scenes: scenes.length ? scenes : undefined
      });
      if (this.active.has(id)) {
        try {
          await this.projects.saveStory(id, stored);
        } catch (error) {
          stored.queue.pop();
          stored.messages = stored.messages.filter((m) => m.id !== turn.id);
          stored.images.splice(
            stored.images.length - input.assetIds.length,
            input.assetIds.length
          );
          throw error;
        }
      } else await this.launch(stored);
      return { id: turn.id, status: "PENDING" };
    }
    if (this.active.has(id)) throw Error("Wait for this story step to finish");
    if (input.action === "image-model") {
      if (!imageModels.includes(input.imageModel))
        throw Error("Unsupported Story image model");
      if (stored.imageModel === input.imageModel) return;
      if (stored.stage === "images" && stored.child) {
        const plan = await this.scripts.getPlan(stored.child);
        if (plan && ["RUNNING", "PENDING"].includes(String(plan.status)))
          throw Error("Wait for the current image render to finish");
        if (plan && ["PAUSED", "FAILED"].includes(String(plan.status)))
          await this.scripts.cancelPlan(stored.child);
        delete stored.child;
      }
      stored.imageModel = input.imageModel;
      return this.projects.saveStory(id, stored, stored.imageModel);
    }
    if (input.action === "image") {
      const entry = stored.images.find((x) => x.asset_id === input.assetId);
      if (!entry) throw Error("Story image not found");
      Object.assign(entry, {
        job: input.job,
        subject: input.subject,
        applied: false,
        by_user: true
      });
      return this.projects.saveStory(id, stored);
    }
    if (input.action === "continue" && stored.status === "awaiting_go_ahead")
      stored.stage = "script";
    else if (
      input.action === "approve" &&
      stored.status === "awaiting_approval"
    )
      stored.stage = "scenes";
    else if (
      input.action !== "retry" ||
      !["running", "failed", "paused"].includes(stored.status)
    )
      throw Error("This story is no longer waiting for that action");
    delete stored.hold;
    if (input.action !== "retry") {
      delete stored.stop;
      stored.status = "running";
    }
    return this.launch(stored);
  }
  private async launch(story: Story) {
    if (this.active.has(story.id)) throw Error("Story is busy");
    if (story.edit) {
      (story.queue ??= []).unshift({ instruction: story.edit });
      delete story.edit;
    }
    if (
      story.queue?.length &&
      (story.status === "done" ||
        story.status === "awaiting_approval" ||
        story.status === "awaiting_go_ahead")
    )
      story.stop = story.status;
    this.active.set(story.id, story);
    story.status = "running";
    if (!story.hold) delete story.error;
    try {
      await this.projects.saveStory(story.id, story);
    } catch (error) {
      this.active.delete(story.id);
      throw error;
    }
    void this.run(story)
      .catch((error) =>
        this.serial(story.id, async () => {
          this.active.delete(story.id);
          story.status = error instanceof PausedStoryJob ? "paused" : "failed";
          story.error = error instanceof Error ? error.message : String(error);
          await this.projects.saveStory(story.id, story);
        })
      )
      .catch((error) => console.error("Could not save story progress", error));
  }
  private async child(story: Story, submit: () => Promise<Row>) {
    if (story.stage === "scenes" || story.stage === "export")
      delete story.sceneErrors;
    let plan = story.child ? await this.scripts.getPlan(story.child) : null;
    if (!plan || plan.status === "CANCELLED") {
      delete story.child;
      const result = await submit();
      const blocked = [
        ...rows(result.blocked),
        ...rows(result.refused),
        ...rows(result.blocked_shots)
      ];
      if (blocked.length) {
        if (story.stage === "scenes" || story.stage === "export") {
          story.sceneErrors = Object.fromEntries(
            blocked.flatMap((item) => {
              const ids = Array.isArray(item.timeline_ids)
                ? item.timeline_ids
                : [item.timeline_id];
              const missing = rows(item.missing)
                .map((m) => [m.token, m.reason].filter(Boolean).join(" – "))
                .filter(Boolean);
              const reason =
                missing.join(", ") ||
                (typeof item.reason === "string" && item.reason
                  ? item.reason.replaceAll("_", " ")
                  : "Check the Scene and reference images.");
              return ids
                .filter((id) => typeof id === "string")
                .map((id) => [id, reason]);
            })
          );
        }
        throw Error(
          "The " +
            story.stage +
            " step needs attention. Check the Scene and reference images."
        );
      }
      if (!result.plan_id) return;
      if (typeof result.plan_id !== "string")
        throw Error("Invalid story job id");
      story.child = result.plan_id;
      await this.save(story);
    } else if (["PAUSED", "FAILED"].includes(String(plan.status)))
      await this.scripts.resumePlan(story.child!);
    if (
      story.stage === "images" &&
      story.imageModel === FREE_STORY_IMAGE_MODEL &&
      plan?.status !== "COMPLETED"
    ) {
      if (!this.renderCloudSheets)
        throw new PausedStoryJob("Reopen Mago Stories to resume cloud images.");
      this.renderCloudSheets(story.child!);
    }
    for (;;) {
      plan = await this.scripts.getPlan(story.child!);
      if (!plan) throw Error("The story job could not be found");
      if (plan.status === "COMPLETED") break;
      if (!["PENDING", "RUNNING"].includes(String(plan.status))) {
        const reason = (plan.error as Row)?.message;
        const description =
          typeof reason === "string" ? reason : "Job " + plan.status;
        if (story.stage === "scenes") {
          story.sceneErrors = Object.fromEntries(
            rows(plan.steps)
              .filter(
                (step) =>
                  step.status === "FAILED" &&
                  typeof step.timeline_id === "string"
              )
              .map((step) => {
                const message = (step.error as Row)?.message;
                return [
                  step.timeline_id,
                  typeof message === "string" && message ? message : description
                ];
              })
          );
        }
        if (plan.status === "CANCELLED") delete story.child;
        if (plan.status === "PAUSED") throw new PausedStoryJob(description);
        throw Error(description);
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    delete story.child;
  }
  private ready(s: Story, edit: PendingEdit) {
    if (s.hold) return !!edit.duringFailure;
    if (s.child) return false;
    switch (edit.after) {
      case "cast":
        return ["images", "scenes", "export"].includes(s.stage);
      case "images":
        return ["scenes", "export"].includes(s.stage);
      case "scenes":
        return s.stage === "export";
      default:
        return (
          (s.stage === "story" && !!s.outline) ||
          chatPhase(s) === "open" ||
          ["images", "scenes", "export"].includes(s.stage)
        );
    }
  }

  private context(s: Story, edit?: PendingEdit) {
    return JSON.stringify({
      idea: s.source ?? s.prompt,
      script: s.script,
      gate: s.stop,
      status: s.hold ?? s.status,
      error: s.error,
      sceneErrors: s.sceneErrors,
      queued: s.queue
        ?.slice(0, edit ? s.queue.indexOf(edit) : undefined)
        .filter((q) => !q.after)
        .map((q) => q.instruction),
      remembered: s.queue
        ?.filter((q) => q !== edit && q.after)
        .map((q) => q.instruction),
      beforeVideoApproval: beforeVideoApproval(s),
      duration: s.length,
      story: s.outline,
      images: s.images,
      change: edit?.instruction,
      nextStage: s.stage,
      completedStages: (["cast", "images", "scenes"] as const).filter((after) =>
        this.ready(s, { after, instruction: "" })
      ),
      history: s.messages
        .filter((m) => m.content && !s.queue?.some((q) => q.messageId === m.id))
        .slice(-CHAT_HISTORY_MESSAGES)
        .map(({ role, content, question, options }) => ({
          role,
          content,
          question,
          options
        }))
    });
  }
  private chatPrompt(s: Story, edit?: PendingEdit) {
    const instructions = chatRules[chatPhase(s)];
    const template =
      s.prompts.chat || frame(localStoryPrompts.chat, s.settings);
    const expanded = template
      .replaceAll("{story_rules}", instructions)
      .replaceAll("{state}", () => this.context(s, edit));
    return template.includes("{state}")
      ? expanded
      : expanded + "\n" + this.context(s, edit);
  }

  private async outline(s: Story) {
    const images = s.images.slice();
    s.outline = await summary(
      (p) => this.complete(p, s.id),
      s.prompt,
      images,
      s.settings
    );
    s.length = s.outline.length_s;
    const reply = message("assistant", "");
    s.messages.push(reply);
    s.versions.push({
      story: s.outline,
      message_id: reply.id,
      created_at: reply.created_at
    });
    if (s.mode === "manual") s.stop = "awaiting_go_ahead";
    else s.stage = "script";
    await this.save(s);
  }

  private async interpret(
    s: Story,
    edit: PendingEdit,
    early: boolean,
    snapshot: { state: Row | null; cut: Row | null } | null,
    sceneIds: string[],
    earlier: StoryAction[]
  ) {
    const context = storyEditContext(
      snapshot?.state ?? {},
      snapshot?.cut ?? {}
    );
    for (const action of earlier) {
      if (action.type === "add_asset")
        context.assets.push({
          token: action.token,
          kind: action.kind,
          name: action.name,
          enabled: true,
          keep: false,
          image_prompt: action.image_prompt,
          versions: []
        });
      if (action.type === "edit_asset") {
        const asset = context.assets.find((k) => k.token === action.token);
        if (asset && action.new_name) asset.name = action.new_name;
        if (asset && action.image_prompt)
          asset.image_prompt = action.image_prompt;
      }
    }
    // A previous queued request might already have moved a Scene. Keep each
    // request's original numbers and resolve them by stable timeline id.
    if (edit.scenes)
      context.scenes = context.scenes
        .map((item, i) => ({
          ...item,
          scene: edit.scenes!.indexOf(sceneIds[i]) + 1
        }))
        .filter((item) => item.scene > 0);
    const prompt = [
      this.chatPrompt(s, edit),
      early ? "" : JSON.stringify(context),
      "Local Story: pictures and video cost zero credits. This app does not add subtitles. The user can add them in a video editor after export.",
      s.hold
        ? "The current step stopped. Answer questions without retrying. Changes will be used on the next retry. Only call retry when the user explicitly requests it."
        : !early && beforeVideoApproval(s)
          ? "Apply queued changes before making the video. Redraw free pictures immediately. Use the Scene tools now for Scene changes."
          : "",
      edit.after
        ? "This is a remembered instruction. Apply it now. Do not defer it again."
        : ""
    ].join("\n");
    return optional(
      chat(
        (p) => this.complete(p, s.id),
        prompt,
        chatPhase(s),
        early ? undefined : context,
        !!s.hold
      )
    );
  }

  private async editStory(
    s: Story,
    edit: PendingEdit,
    prepared: Map<string, ChatChange | undefined>
  ) {
    const phase = chatPhase(s);
    const early = phase !== "cast";
    const snapshot = early ? null : await this.scripts.getSnapshot(s.id);
    if (!early && !snapshot?.state) throw Error("Story cast is unavailable");
    const sceneIds = visibleStoryShots(snapshot?.state ?? {}).map((x) =>
      String(x.timeline_id)
    );
    // Resolve queued turns before committing the first one. A cancellation
    // discards only its predecessors. Cache by message ID across state clones.
    const earlier: StoryAction[] = [];
    for (const item of s.queue!) {
      if (!item.messageId || !this.ready(s, item)) continue;
      if (!prepared.has(item.messageId)) {
        const result = await this.interpret(
          s,
          item,
          early,
          snapshot,
          sceneIds,
          earlier
        );
        prepared.set(item.messageId, result);
      }
      const result = prepared.get(item.messageId);
      if (result?.cancel) {
        edit = item;
        break;
      }
      if (result) earlier.push(...result.actions);
    }
    const change = edit.messageId
      ? prepared.get(edit.messageId)
      : await this.interpret(s, edit, early, snapshot, sceneIds, []);
    const images = structuredClone(s.images);
    const run = (p: string) => this.complete(p, s.id);
    let revision: Summary | undefined;
    if (
      change &&
      phase === "story" &&
      (change.revision || change.uploads.length)
    ) {
      for (const upload of change.uploads) {
        const image = images.find((i) => i.asset_id === upload.asset_id);
        if (image) Object.assign(image, upload, { by_user: true });
      }
      revision = await summary(
        run,
        s.prompt,
        images,
        s.settings,
        s.outline,
        change.revision || edit.instruction
      );
    }
    await this.serial(s.id, async () => {
      let next = structuredClone(s);
      let committed = false;
      const index = s.queue!.indexOf(edit);
      next.queue!.splice(index, 1);
      try {
        if (!change) throw new StoryEditError({ code: "rephrase" });
        if (change.cancel) next.queue!.splice(0, index);
        if (change.approve) {
          if (s.stop !== "awaiting_approval" && s.stop !== "awaiting_go_ahead")
            throw new StoryEditError({ code: "noApproval" });
          next.stage = early ? "script" : "scenes";
          next.stop = undefined;
        }
        if (change.retry) {
          next.hold = undefined;
          next.error = undefined;
        }
        // A corrected request must be replanned on retry. A question leaves
        // the original job and error available for an explicit resume.
        if (
          s.hold &&
          (change.revision || change.actions.length || change.uploads.length)
        ) {
          next.child = undefined;
          if (s.stage === "story" && s.mode === "manual")
            next.stop = "awaiting_go_ahead";
          else if (early) next.stage = "script";
        }
        for (const upload of change.uploads) {
          const image = next.images.find((i) => i.asset_id === upload.asset_id);
          if (!image) throw new StoryEditError({ code: "unattachedImage" });
          Object.assign(image, upload, { by_user: true, applied: false });
          if (!early) {
            // An explicit replacement supersedes the earlier upload for this
            // token. It must not be rematched onto a different cast member.
            for (const previous of next.images) {
              if (previous !== image && previous.token === upload.subject) {
                previous.job = "idea_only";
                previous.subject = "";
                delete previous.token;
              }
            }
            image.token = upload.subject;
            if (next.stage !== "images" || next.imageTokens)
              next.imageTokens = [
                ...new Set([...(next.imageTokens ?? []), upload.subject])
              ];
            next.restoredImages = next.restoredImages?.filter(
              (t) => t !== upload.subject
            );
            next.stage = "images";
            next.stop = undefined;
          }
        }
        if (phase === "open" && (change.revision || change.uploads.length)) {
          const current =
            s.script || s.source || storySource(s.prompt, s.images, s.outline);
          next.source =
            current +
            "\n\nCHANGE REQUESTED BY THE USER: " +
            (change.revision || edit.instruction);
          next.script = undefined;
          next.casting = undefined;
          next.stage = "script";
        }
        if (revision) {
          next.outline = revision;
          next.length = revision.length_s;
          next.images.splice(0, images.length, ...images);
        }
        for (const a of change.actions) {
          if (
            a.type === "edit_asset" &&
            a.reference_asset_ids?.some(
              (id) => !next.images.some((i) => i.asset_id === id)
            )
          )
            throw new StoryEditError({ code: "attachedOnly" });
          if (a.type === "edit_asset" && a.keep === false) {
            for (const image of next.images) {
              if (image.token === a.token && image.job === "use_as_is") {
                image.job = "draw_from";
                // An applied upload won't go through matchImages again.
                if (image.applied && typeof image.asset_id === "string")
                  a.reference_asset_ids ??= [image.asset_id];
              }
            }
          }
          if ("scene" in a && edit.scenes) {
            const target = sceneIds.indexOf(edit.scenes[a.scene - 1]);
            if (target < 0) throw new StoryEditError({ code: "removedScene" });
            a.scene = target + 1;
          }
        }
        for (const reminder of change.remember ?? []) {
          if (edit.after || this.ready(s, reminder))
            throw new StoryEditError({ code: "noLaterStage" });
          next.queue!.push({ ...reminder, scenes: edit.scenes });
        }
        const reply = {
          ...message("assistant", change.reply),
          ...(change.feedback && { local_feedback: change.feedback }),
          ...change.questionFields,
          cards: storyShownCards(
            snapshot?.state ?? {},
            change.show,
            edit.scenes
          )
        };
        const cards = (result?: StoryEditResult) =>
          storyChangeCards(
            snapshot?.state ?? {},
            snapshot?.cut ?? {},
            change.actions,
            change.uploads,
            result
          ).filter((card) => {
            // Several queued turns can share a single pending redraw.
            if (
              card.type !== "asset" ||
              !s.imageTokens?.includes(String(card.token))
            )
              return true;
            return !s.messages.some((turn) =>
              rows(turn.cards).some(
                (previous) =>
                  previous.type === "asset" &&
                  previous.token === card.token &&
                  previous.before_asset_id === card.before_asset_id
              )
            );
          });
        next.messages.push(reply);
        if (revision)
          next.versions.push({
            story: revision,
            message_id: reply.id,
            created_at: reply.created_at
          });
        if (change.actions.length) {
          await this.scripts.commitStoryEdit(
            s.id,
            change.actions,
            sceneIds,
            (result) => {
              reply.cards = cards(result);
              this.scheduleRenders(next, result, rows(snapshot?.state?.keys));
              return next;
            }
          );
          committed = true;
        } else if (!early && change.uploads.length) {
          reply.cards = cards();
          if (next.imageTokens) {
            const pictures = new Set(next.imageTokens);
            includeDesignVariants(
              pictures,
              rows(snapshot?.state?.keys),
              new Set(next.restoredImages)
            );
            next.imageTokens = [...pictures];
          }
        }
      } catch (error) {
        if (
          !(
            error instanceof StoryEditError ||
            error instanceof z.ZodError ||
            error instanceof SyntaxError
          )
        )
          throw error;
        next = structuredClone(s);
        next.queue = s.queue!.filter((x) => x !== edit);
        next.messages = [
          ...s.messages,
          {
            ...message("assistant", ""),
            local_feedback:
              error instanceof StoryEditError
                ? error.feedback
                : { code: "rephrase" }
          }
        ];
      }
      if (!committed) await this.projects.saveStory(s.id, next);
      const superseded = s.child && !next.child ? s.child : undefined;
      Object.assign(s, next);
      if (superseded) {
        const plan = await this.scripts.getPlan(superseded);
        if (plan && ["PAUSED", "FAILED"].includes(String(plan.status)))
          await this.scripts.cancelPlan(superseded);
      }
    });
  }

  private scheduleRenders(s: Story, result: StoryEditResult, keys: Row[]) {
    const restored = new Set(s.restoredScenes);
    for (const id of result.editedScenes) restored.delete(id);
    for (const id of result.restoredScenes) restored.add(id);
    s.restoredScenes = [...restored];
    for (const id of [...result.editedScenes, ...result.restoredScenes])
      delete s.restoredSceneInputs?.[id];
    s.reroll = [
      ...new Set([...(s.reroll ?? []), ...(result.reroll ?? [])])
    ].filter((id) => !restored.has(id));
    const pictures = new Set(s.imageTokens);
    const pinned = new Set(s.restoredImages);
    for (const token of result.restoredImages) {
      pictures.delete(token);
      pinned.add(token);
    }
    for (const token of result.images) {
      pictures.add(token);
      pinned.delete(token);
    }
    includeDesignVariants(pictures, keys, pinned);
    s.restoredImages = [...pinned];
    if (pictures.size || s.stage === "images") {
      if (s.stage !== "images" || s.imageTokens) s.imageTokens = [...pictures];
      s.stage = "images";
      s.stop = undefined;
    } else {
      // The Scene planner skips unchanged renders by fingerprint. Explicitly
      // restored takes remain pinned even if their prompt has since changed.
      s.stage = "scenes";
      s.stop =
        s.mode === "manual" && s.stop !== undefined
          ? "awaiting_approval"
          : undefined;
    }
  }

  private async run(s: Story) {
    const prepared = new Map<string, ChatChange | undefined>();
    for (;;) {
      const finished = await this.serial(s.id, async () => {
        const stop = s.hold ?? s.stop;
        if (!stop || s.queue?.some((edit) => this.ready(s, edit))) return false;
        s.status = stop;
        await this.projects.saveStory(s.id, s);
        this.active.delete(s.id);
        return true;
      });
      if (finished) return;
      for (const entry of s.images) {
        if (
          !entry.caption &&
          this.describeImage &&
          typeof entry.asset_id === "string"
        ) {
          entry.caption = await this.describeImage(entry.asset_id);
          await this.save(s);
        }
      }
      const edit = s.queue?.find((item) => this.ready(s, item));
      if (edit) await this.editStory(s, edit, prepared);
      else if (s.stage === "story") await this.outline(s);
      else await this.step(s, prepared);
    }
  }

  private async step(s: Story, prepared: Map<string, ChatChange | undefined>) {
    const projectId = s.id;
    const save = () => this.save(s);
    if (s.stage === "script") {
      const source = s.source ?? storySource(s.prompt, s.images, s.outline);
      // The writer uses the same model slot as chat. Check for rewrites
      // between calls so a superseded draft can never reach casting.
      const write = async (prompt: string) => {
        const answer = await this.complete(prompt, projectId);
        for (;;) {
          const edit = s.queue?.find((item) => this.ready(s, item));
          if (!edit) return answer;
          await this.editStory(s, edit, prepared);
          if (s.source !== undefined && s.source !== source)
            throw new ScriptReplaced();
        }
      };
      const result = await writeScript(write, {
        source,
        images: s.images.slice(),
        settings: s.settings,
        writer: s.prompts.story,
        customCasting: !!s.prompts.casting
      }).catch((error) => {
        if (error instanceof ScriptReplaced) return undefined;
        throw error;
      });
      if (!result) return;
      s.script = result.script;
      s.casting = result.casting;
      s.length = result.target;
      s.warnings = result.warnings;
      s.arcs = storyArcs(s);
      if (!isDeepStrictEqual(s.arcs.at(-1)?.arc, result.arc))
        s.arcs.push({ arc: result.arc, ...historyAnchor(s) });
      s.arc = result.arc;
      s.beats = result.beats;
      s.stage = "cast";
      await save();
      return;
    }
    if (s.stage === "cast") {
      await this.child(s, () =>
        this.scripts.cast(
          {
            projectId,
            script: s.script!,
            targetDurationS: s.length,
            castingInstructions: s.prompts.casting,
            engine: "minimax_h3_max",
            isCharacterDesignVersionsRequested: true,
            isSeparateCameraRequested: true
          },
          s.casting ?? null
        )
      );
      delete s.casting;
      s.stage = "images";
      await save();
      return;
    }
    if (s.stage === "images") {
      const keys = rows(
        (await this.scripts.getSnapshot(projectId))?.state?.keys
      );
      if (!s.child) {
        const pending = s.images.slice();
        const matches = await matchImages(
          (p) => this.complete(p, projectId),
          pending,
          keys
        );
        for (const [entry, target] of matches) {
          if (entry.job === "use_as_is") {
            if (target.effective_asset_id !== entry.asset_id)
              await this.scripts.update({
                projectId,
                operation: "add-sheet-image",
                payload: { token: target.token, assetId: entry.asset_id }
              });
          } else {
            await this.scripts.update({
              projectId,
              operation: "edit-sheet",
              payload: {
                token: target.token,
                reference_asset_ids: [entry.asset_id],
                reference_instruction:
                  entry.reference_instruction ||
                  "Follow the supplied reference."
              }
            });
          }
          entry.token = target.token;
          entry.applied = true;
        }
        const styles = pending.filter((i) => i.job === "style" && !i.applied);
        if (styles.length) {
          const castWithoutReference = keys.filter(
            (key) =>
              key.role !== "storyboard" &&
              key.enabled !== false &&
              !key.parent_token &&
              !pending.some((i) => i.applied && i.token === key.token) &&
              !(
                Array.isArray(key.reference_asset_ids) &&
                key.reference_asset_ids.length
              )
          );
          const styleImageIdsByToken = await pickStyleImages(
            (p) => this.complete(p, projectId),
            castWithoutReference,
            styles
          );
          for (const key of castWithoutReference) {
            await this.scripts.update({
              projectId,
              operation: "edit-sheet",
              payload: {
                token: key.token,
                reference_asset_ids: styleImageIdsByToken.get(
                  String(key.token)
                ),
                reference_instruction: rules.style
              }
            });
          }
          for (const image of styles) image.applied = true;
          if (
            castWithoutReference.length &&
            styles.length > MAX_SHEET_REFERENCES
          )
            s.messages.push({
              ...message("assistant", ""),
              local_feedback: describeStylePicks(
                s.images,
                styles,
                castWithoutReference,
                styleImageIdsByToken
              )
            });
        }
        await save();
      }
      const kept = new Set(
        s.images.filter((x) => x.job === "use_as_is").map((x) => x.asset_id)
      );
      const tokens = rows(
        (await this.scripts.getSnapshot(projectId))?.state?.keys
      )
        .filter(
          (k) =>
            k.role !== "storyboard" &&
            k.enabled !== false &&
            !k.story_keep &&
            !s.restoredImages?.includes(String(k.token)) &&
            (!s.imageTokens || s.imageTokens.includes(String(k.token))) &&
            !kept.has(k.effective_asset_id)
        )
        .map((k) => String(k.token));
      if (s.child || tokens.length)
        await this.child(s, () =>
          this.scripts.generateStorySheets({
            redrawUploads: s.images.flatMap((image) =>
              image.job === "draw_from" && typeof image.token === "string"
                ? [image.token]
                : []
            ),
            projectId,
            isDryRun: false,
            tokens,
            settings: {
              render_model: s.imageModel,
              ...(s.imageModel === FREE_STORY_IMAGE_MODEL
                ? { story_free_images: true }
                : {})
            }
          })
        );
      s.stage = "scenes";
      delete s.imageTokens;
      delete s.restoredImages;
      if (s.mode === "manual") s.stop = "awaiting_approval";
      await save();
      return;
    }
    if (s.stage === "scenes") {
      const timelineIds = s.restoredScenes?.length
        ? unpinnedScenes(
            s,
            (await this.scripts.getSnapshot(projectId))?.state ?? {}
          )
        : undefined;
      if (s.child || timelineIds === undefined || timelineIds.length)
        await this.child(s, () =>
          this.scripts.generateStoryShots({
            timelineIds,
            rerollTimelineIds: s.reroll,
            projectId,
            isDryRun: false,
            outputSize: storySize(s.settings),
            videoSettings: {
              prompt_rewrite: "mago",
              vertical_crop: verticalStory(s.settings),
              crop_kept_percent: keptPercent(s.settings),
              engine: "minimax_h3_local"
            }
          })
        );
      delete s.reroll;
      s.stage = "export";
      await save();
      return;
    }
    if (s.stage === "export") {
      await this.child(s, () =>
        this.scripts.exportCut({
          projectId,
          isDryRun: false,
          storyFinish: {
            vertical: s.settings.crop_aspect === "9:16",
            shortEdge:
              s.settings.final_resolution === "1080p"
                ? 1080
                : s.settings.final_resolution === "720p"
                  ? 720
                  : null
          }
        })
      );
      const result = (await this.scripts.getSnapshot(projectId))?.cut
        ?.export as Row;
      if (!result?.url) throw Error("No local export was produced");
      if (s.exports.at(-1)?.asset_id !== result.asset_id)
        s.exports.push({
          ...result,
          variant: null,
          thumbnail_url: null,
          ...historyAnchor(s)
        });
      s.stop = "done";
      await save();
    }
  }
  private async view(s: Story, name: string, interrupted = false) {
    const snapshot = await this.scripts.getSnapshot(s.id);
    const beforeApproval = beforeVideoApproval(s);
    const clips = rows(snapshot?.cut?.shots);
    const scenes = visibleStoryShots(snapshot?.state ?? {}).map((shot, i) => {
      const clip = clips.find((c) => c.timeline_id === shot.timeline_id);
      const latest = rows(clip?.versions).at(-1);
      const error =
        s.sceneErrors?.[String(shot.timeline_id)] ??
        (typeof latest?.rejected_reason === "string"
          ? latest.rejected_reason
          : null);
      const failed =
        !!error ||
        ["error", "failed", "cancelled", "rejected"].includes(
          String(latest?.status).toLowerCase()
        );
      return {
        number: i + 1,
        timeline_id: shot.timeline_id,
        asset_id: clip?.asset_id ?? null,
        sequence_id:
          shot.sequence_id != null && Number.isInteger(Number(shot.sequence_id))
            ? Number(shot.sequence_id)
            : i + 1,
        heading: shot.heading ?? null,
        url: clip?.url ?? null,
        poster_url: clip?.poster_url ?? null,
        status: failed
          ? "failed"
          : clip?.url
            ? "ready"
            : !beforeApproval && s.stage === "scenes" && s.status === "running"
              ? "rendering"
              : "waiting",
        error,
        duration_s: shot.duration_s ?? null
      };
    });
    const cast = rows(snapshot?.state?.keys)
      .filter((k) => k.role !== "storyboard" && k.enabled !== false)
      .map((k) => {
        const selected = rows(k.images).find(
          (x) => x.asset_id === k.effective_asset_id
        );
        return {
          token: k.token,
          name: k.name ?? k.token,
          kind: k.kind,
          prompt: k.prompt ?? null,
          url: selected?.url ?? null,
          asset_id: selected?.asset_id ?? null,
          status: selected
            ? "ready"
            : s.stage === "images" && s.status === "running"
              ? "rendering"
              : "waiting"
        };
      });
    const gate =
      s.status === "awaiting_go_ahead"
        ? "story"
        : s.status === "awaiting_approval"
          ? "assets"
          : null;
    return {
      project_id: s.id,
      name,
      prompt: s.prompt,
      source: s.source ?? s.prompt,
      script: s.script ?? null,
      target_duration_s: s.length,
      engine_id: "minimax_h3_local",
      local_image_model: s.imageModel,
      before_video_approval: beforeApproval,
      queued_edits: s.queue?.filter((q) => !q.after).length ?? 0,
      remembered_edits: s.queue?.filter((q) => q.after).length ?? 0,
      arc: s.arc ?? null,
      arcs: storyArcs(s),
      warnings: s.warnings ?? [],
      pipeline: {
        plan_id: s.child ?? s.id,
        status: s.status,
        stage: s.stage,
        ...(interrupted && { local_feedback: { code: "interrupted" } }),
        error: s.error ?? null
      },
      cast,
      scenes,
      approval:
        gate === "assets"
          ? {
              scenes: scenes.map((x) => x.number),
              seconds:
                scenes.reduce(
                  (total, x) => total + Number(x.duration_s ?? 0),
                  0
                ) || s.length,
              estimated_usd: 0,
              estimated_credits: 0,
              reason: null
            }
          : null,
      final: s.status === "done" ? s.exports.at(-1) : null,
      exports: s.exports,
      mode: s.mode,
      story: s.outline,
      stories: s.versions,
      gate,
      next_step: gate
        ? {
            gate,
            label: gate === "story" ? "Draw pictures" : "Generate video",
            action: gate === "story" ? "continue" : "approve",
            estimated_credits: null,
            examples: []
          }
        : null,
      images: s.images,
      reference_images: s.images.map((x) => attachment(String(x.asset_id))),
      render_settings: s.settings,
      prompt_overrides: s.prompts
    };
  }
}
