import { i18n } from "@config/i18n";
import { ShortSchema, ShortChatMessagesSchema } from "@schemas/short";
import { describe, expect, it, vi } from "vitest";

import { LocalStoryService } from "../../../desktop/main/scriptProjects/localStoryService";
import fixtureData from "../../../desktop/main/scriptProjects/stories/backend.fixtures.json";
import { prompts } from "../../../desktop/main/scriptProjects/stories/contracts.generated";
import type {
  StoryAction,
  StoryEditResult
} from "../../../desktop/main/scriptProjects/storyEdits";
import { LOCAL_STORY_FEEDBACK_CODES } from "../../../desktop/shared/localStoryFeedback";

import {
  localStoryPrompts,
  resolveStoryImages,
  FREE_STORY_IMAGE_MODEL
} from "./localStories";

const start = {
  action: "start",
  mode: "manual",
  projectId: "local",
  prompt: "A cat. 60 seconds",
  assetIds: [],
  settings: {
    render_resolution: "480p",
    crop_aspect: "9:16",
    final_resolution: "1080p"
  },
  imageModel: "qwen_image_2512_local",
  prompts: localStoryPrompts
} as const;
function fixture() {
  const project = {
    name: "cat",
    origin: "local",
    settings: {
      type: "script_to_shots",
      local_story: undefined as object | undefined
    }
  };
  const projects = {
    listStories: async () => [],
    get: async () => structuredClone(project),
    saveStory: async (_: string, s: object) => {
      project.settings.local_story = structuredClone(s);
    }
  };
  const plan = async () => ({ plan_id: "child" });
  const cat = { kind: "character", name: "Cat", token: "cat" };
  const scripts = {
    commitStoryEdit: vi.fn(
      async (
        id: string,
        actions: StoryAction[],
        _ids: string[],
        next: (result: StoryEditResult) => object
      ) => {
        await projects.saveStory(
          id,
          next({
            images: actions.flatMap((a) =>
              a.type === "edit_asset" && a.image_prompt ? [a.token] : []
            ),
            restoredImages: actions.flatMap((a) =>
              a.type === "restore_asset_version" ? [a.token] : []
            ),
            restoredScenes: actions.flatMap((a) =>
              a.type === "restore_scene_take" ? [_ids[a.scene - 1]] : []
            ),
            editedScenes: actions.flatMap((a) =>
              a.type === "reroll_scene" ||
              (a.type === "edit_scene" && a.video_prompt)
                ? [_ids[a.scene - 1]]
                : []
            )
          })
        );
      }
    ),
    update: vi.fn(plan),
    resumePlan: vi.fn(plan),
    cancelPlan: vi.fn(plan),
    cast: vi.fn(plan),
    generateStorySheets: vi.fn(plan),
    generateStoryShots: vi.fn(plan),
    exportCut: vi.fn(plan),
    getPlan: vi.fn(async () => ({ status: "COMPLETED" })),
    getSnapshot: async () => ({
      state: {
        keys: [cat],
        shots: [{ timeline_id: "scene", sequence_id: 1 }]
      },
      cut: {
        export: {
          asset_id: "film",
          plan_id: "child",
          url: "mago-media://asset/film",
          stale: false
        }
      }
    })
  };
  const complete = vi.fn(async (prompt: string) =>
    JSON.stringify(
      prompt.startsWith("You plan short ")
        ? fixtureData.plan
        : prompt.startsWith(prompts.scene_writer.slice(0, 40))
          ? fixtureData.scene
          : prompt.includes("CHARACTERS:")
            ? { characters: [], environments: [], props: [], crowds: [] }
            : {
                title: "Cat",
                logline: "A cat runs.",
                genre: "Comedy",
                characters: ["Cat"],
                places: ["Rome"],
                length_s: 60,
                user_set_length: true,
                images: [],
                beats: ["Run"]
              }
    )
  );
  const create = () => new LocalStoryService(projects, scripts, complete);
  const service = create();
  const read = async () =>
    ShortSchema.parse(
      await service.request({ action: "read", projectId: "local" })
    );
  const wait = async (status: string) =>
    vi.waitFor(async () => expect((await read()).pipeline.status).toBe(status));
  const send = (message: string) =>
    service.request({
      action: "message",
      projectId: "local",
      message,
      assetIds: []
    });
  return { service, create, scripts, complete, read, wait, project, send, cat };
}
const sceneEdit = (heading: string) => ({
  name: "edit_scene",
  args: { scene: 1, heading, summary: heading }
});
const calls = (...actions: object[]) => JSON.stringify({ calls: actions });

describe("local Stories", () => {
  it.each(["en", "sv"])(
    "translates all desktop Story feedback in %s",
    (language) => {
      const translate = i18n.getFixedT(language);
      for (const code of LOCAL_STORY_FEEDBACK_CODES) {
        const key = "social_media_creator.localFeedback." + code;
        expect(i18n.getResource(language, "translation", key)).toBeTruthy();
        expect(
          translate(key, {
            scene: 3,
            token: "fox",
            styleImageCount: 5,
            styleImagesPerPicture: 3,
            picks: "- Fox: 1, 2, 3",
            unusedImages: "4, 5"
          })
        ).not.toContain("{{");
      }
      expect(
        translate("social_media_creator.localFeedback.locked", { scene: 3 })
      ).toBe(language === "sv" ? "Scen 3 är låst." : "Scene 3 is locked.");
    }
  );

  it("reports an interrupted run with localizable feedback after restart", async () => {
    const { service, wait, project, create } = fixture();
    await service.request({ ...start, assetIds: [] });
    await wait("awaiting_go_ahead");
    Object.assign(project.settings.local_story!, { status: "running" });
    const short = ShortSchema.parse(
      await create().request({ action: "read", projectId: "local" })
    );
    expect(short.pipeline).toMatchObject({
      status: "paused",
      local_feedback: { code: "interrupted" }
    });
  });

  it("keeps a restored take across exports until its references change", async () => {
    const { service, scripts, complete, send, wait } = fixture();
    const snapshot = await scripts.getSnapshot();
    snapshot.state.shots.push({ timeline_id: "other", sequence_id: 2 });
    scripts.getSnapshot = async () => snapshot;
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await wait("done");
    complete.mockResolvedValueOnce(
      calls({
        name: "restore_scene_take",
        args: { scene: 1, take: 1, summary: "Restored" }
      })
    );
    await send("Restore the first take");
    await wait("done");
    const editOther = async () => {
      complete.mockResolvedValueOnce(
        calls({
          name: "edit_scene",
          args: { scene: 2, prompt: "The cat runs", summary: "Running" }
        })
      );
      await send("Make the cat run in Scene 2");
      await wait("done");
    };
    await editOther();
    expect(scripts.generateStoryShots).toHaveBeenLastCalledWith(
      expect.objectContaining({ timelineIds: ["other"] })
    );
    Object.assign(snapshot.state.shots[0], {
      references: { characters: [{ token: "cat", asset_id: "new-image" }] }
    });
    await editOther();
    expect(scripts.generateStoryShots).toHaveBeenLastCalledWith(
      expect.objectContaining({ timelineIds: undefined })
    );
  });

  it.each(["edit_asset", "restore_asset_version"])(
    "refreshes dependent designs on %s",
    async (name) => {
      const { service, scripts, complete, send, wait } = fixture();
      const snapshot = await scripts.getSnapshot();
      const variant = {
        kind: "character",
        name: "Older cat",
        token: "cat--older"
      };
      snapshot.state.keys.push(
        variant,
        Object.assign({ ...variant, token: "kitten" }, { master_token: "cat" }),
        Object.assign({ ...variant, token: "cat--kept" }, { story_keep: true }),
        Object.assign({ ...variant, token: "cat--hidden" }, { enabled: false }),
        { ...variant, token: "dog--younger" }
      );
      scripts.getSnapshot = async () => snapshot;
      await service.request({ ...start, mode: "auto", assetIds: [] });
      await wait("done");
      scripts.generateStorySheets.mockClear();
      const redraw = name === "edit_asset";
      complete.mockResolvedValueOnce(
        calls({
          name,
          args: {
            name: "Cat",
            summary: "Updated",
            ...(redraw ? { prompt: "Orange cat" } : { version: 1 })
          }
        })
      );
      await send("Change the cat");
      await wait("done");
      expect(scripts.generateStorySheets).toHaveBeenCalledWith(
        expect.objectContaining({
          tokens: [...(redraw ? ["cat"] : []), "cat--older", "kitten"]
        })
      );
    }
  );

  it("keeps question controls and show cards on a read-only chat turn", async () => {
    const { service, complete, send, wait, scripts, read } = fixture();
    const snapshot = await scripts.getSnapshot();
    snapshot.state.keys.push(
      Object.assign(
        { token: "former", name: "Removed", kind: "character" },
        { enabled: false }
      )
    );
    scripts.getSnapshot = async () => snapshot;
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await wait("done");
    expect((await read()).cast.map((member) => member.name)).toEqual(["Cat"]);
    complete.mockResolvedValueOnce(
      calls({
        name: "reply",
        args: {
          message: "Here they are.",
          question: " Which one? ",
          options: [" Cat ", " ", "Scene 1"],
          custom_answer_label: "Other",
          show: [
            "CAT",
            "scene 1",
            "story",
            "Script",
            "Removed",
            "scene 99",
            "unknown"
          ]
        }
      })
    );
    await send("Show Cat, Scene 1, the story and script");
    await wait("done");
    const messages = ShortChatMessagesSchema.parse(
      await service.request({ action: "chat", projectId: "local" })
    );
    expect(messages.at(-1)).toMatchObject({
      content: "Here they are.",
      question: "Which one?",
      options: ["Cat", "Scene 1"],
      custom_answer_label: "Other",
      cards: [
        { type: "asset", change: "show", token: "cat", name: "Cat" },
        { type: "scene", change: "show", timeline_id: "scene" },
        { type: "story", change: "show" },
        { type: "script", change: "show" }
      ]
    });
    expect(scripts.commitStoryEdit).not.toHaveBeenCalled();
    expect(scripts.exportCut).toHaveBeenCalledOnce();
  });

  it("replaces a script in progress before casting and anchors the new arc to the reply", async () => {
    const { service, scripts, wait, complete, send, read } = fixture();
    let release!: () => void;
    complete.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = () => resolve(JSON.stringify(fixtureData.plan));
        })
    );
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await vi.waitFor(() => expect(release).toBeDefined());
    await send("Make the ending happy");
    complete.mockResolvedValueOnce(
      calls({
        name: "rewrite_story",
        args: {
          instruction: "Give Cat a happy ending",
          summary: "Changing the ending."
        }
      })
    );
    release();
    await wait("done");
    expect(complete.mock.calls[1][0]).toContain('"name":"rewrite_story"');
    expect(complete.mock.calls[2][0]).toContain(
      start.prompt + "\n\nCHANGE REQUESTED BY THE USER: Give Cat a happy ending"
    );
    expect(scripts.cast).toHaveBeenCalledOnce();
    expect(scripts.commitStoryEdit).not.toHaveBeenCalled();
    const messages = ShortChatMessagesSchema.parse(
      await service.request({ action: "chat", projectId: "local" })
    );
    const short = await read();
    expect(short.arcs).toEqual([
      {
        arc: short.arc,
        message_id: messages.at(-1)?.id,
        created_at: expect.any(String)
      }
    ]);
    expect(short.exports?.at(-1)?.message_id).toBe(messages.at(-1)?.id);
    expect(short.queued_edits).toBe(0);
  });

  it("retains a legacy arc and skips repeated arcs when resuming script preparation", async () => {
    const { service, project, complete, send, wait, read, scripts } = fixture();
    scripts.cast.mockRejectedValueOnce(Error("Casting unavailable"));
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await wait("failed");
    const initial = await read();
    const legacy = { ...initial.arc!, hook: "An earlier opening" };
    Object.assign(project.settings.local_story!, {
      arc: legacy,
      arcs: undefined
    });
    expect((await read()).arcs).toEqual([
      { arc: legacy, message_id: null, created_at: null }
    ]);
    complete.mockResolvedValueOnce(
      calls({
        name: "rewrite_story",
        args: {
          instruction: "Change the opening",
          summary: "Changing the opening."
        }
      })
    );
    await send("Change the opening");
    await wait("failed");
    await service.request({ action: "retry", projectId: "local" });
    await wait("done");
    const rewritten = await read();
    expect(rewritten.arcs).toEqual([
      { arc: legacy, message_id: null, created_at: null },
      {
        arc: initial.arc,
        message_id: expect.any(String),
        created_at: expect.any(String)
      }
    ]);
    Object.assign(project.settings.local_story!, {
      stage: "script",
      status: "paused",
      stop: undefined
    });
    await service.request({ action: "retry", projectId: "local" });
    await wait("done");
    expect((await read()).arcs).toEqual(rewritten.arcs);
  });

  it("keeps each distinct export next to the turn that produced it", async () => {
    const { service, scripts, wait, complete, send, read } = fixture();
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await wait("done");
    const snapshot = await scripts.getSnapshot();
    snapshot.cut.export.asset_id = "second";
    scripts.getSnapshot = async () => snapshot;
    complete.mockResolvedValueOnce(calls(sceneEdit("Pier")));
    await send("Set Scene 1 on a pier");
    await wait("done");
    const messages = ShortChatMessagesSchema.parse(
      await service.request({ action: "chat", projectId: "local" })
    );
    complete.mockResolvedValueOnce(calls(sceneEdit("Pier")));
    await send("Set Scene 1 on a pier again");
    await wait("done");
    expect((await read()).exports).toMatchObject([
      { asset_id: "film", message_id: null },
      { asset_id: "second", message_id: messages.at(-1)?.id }
    ]);
  });

  it("identifies a paused render by timeline id, retains its playable take and clears the error on retry", async () => {
    const { service, scripts, read, wait } = fixture();
    const snapshot = await scripts.getSnapshot();
    snapshot.state.shots.push({ timeline_id: "other", sequence_id: 2 });
    Object.assign(snapshot.cut, {
      shots: [{ timeline_id: "scene", url: "mago-media://asset/old" }]
    });
    scripts.getSnapshot = async () => snapshot;
    scripts.getPlan
      .mockResolvedValueOnce({ status: "COMPLETED" })
      .mockResolvedValueOnce({ status: "COMPLETED" })
      .mockResolvedValue(
        Object.assign(
          { status: "PAUSED" },
          {
            steps: [
              {
                timeline_id: "scene",
                status: "FAILED",
                error: { message: "Render interrupted" }
              }
            ]
          }
        )
      );
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await wait("paused");
    expect((await read()).scenes).toMatchObject([
      {
        status: "failed",
        error: "Render interrupted",
        url: "mago-media://asset/old"
      },
      { status: "waiting", error: null }
    ]);
    scripts.getPlan.mockResolvedValue({ status: "COMPLETED" });
    await service.request({ action: "retry", projectId: "local" });
    await wait("done");
    expect((await read()).scenes[0]).toMatchObject({
      status: "ready",
      error: null
    });
  });

  it("keeps the manual video gate when a Scene edit includes approval", async () => {
    const { service, complete, wait, send, scripts } = fixture();
    await service.request({ ...start, assetIds: [] });
    await wait("awaiting_go_ahead");
    await service.request({ action: "continue", projectId: "local" });
    await wait("awaiting_approval");
    const approval = { name: "approve_render", args: { summary: "Starting." } };
    complete.mockResolvedValueOnce(calls(sceneEdit("Pier"), approval));
    await send("Set Scene 1 on a pier");
    await wait("awaiting_approval");
    expect(scripts.commitStoryEdit).toHaveBeenCalledOnce();
    expect(scripts.generateStoryShots).not.toHaveBeenCalled();
    complete.mockResolvedValueOnce(calls(approval));
    await send("Go ahead");
    await wait("done");
    expect(scripts.generateStoryShots).toHaveBeenCalledOnce();
  });

  it("cancels earlier queued changes and keeps later turns", async () => {
    const { service, scripts, wait, send, complete, read } = fixture();
    let release!: () => void;
    scripts.generateStoryShots.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = () => resolve({ plan_id: "video" });
        })
    );
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await vi.waitFor(() => expect(release).toBeDefined());
    await send("Set Scene 1 on a pier");
    await send("Cancel my changes");
    await send("Set Scene 1 in Rome");
    complete
      .mockResolvedValueOnce(calls(sceneEdit("Pier")))
      .mockResolvedValueOnce(
        calls({
          name: "cancel_queued_changes",
          args: { summary: "Cancelled." }
        })
      )
      .mockResolvedValueOnce(calls(sceneEdit("Rome")));
    release();
    await wait("done");
    expect(scripts.commitStoryEdit.mock.calls.map((call) => call[1])).toEqual([
      [{ type: "edit_scene", scene: 1, heading: "Rome" }]
    ]);
    expect((await read()).queued_edits).toBe(0);
  });

  it("honors a cancellation received while interpreting a pending turn", async () => {
    const { service, scripts, wait, send, complete } = fixture();
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await wait("done");
    let finish!: () => void;
    complete
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = () => resolve(calls(sceneEdit("Pier")));
          })
      )
      .mockResolvedValueOnce(
        calls({
          name: "cancel_queued_changes",
          args: { summary: "Cancelled." }
        })
      );
    await send("Set Scene 1 on a pier");
    await vi.waitFor(() => expect(finish).toBeDefined());
    await send("Cancel that");
    finish();
    await wait("done");
    expect(scripts.commitStoryEdit).not.toHaveBeenCalled();
  });

  it.each(["failed", "paused"])(
    "answers questions without resuming a %s job",
    async (status) => {
      const { service, scripts, wait, send, complete, read } = fixture();
      scripts.getPlan.mockResolvedValue({ status: status.toUpperCase() });
      await service.request({ ...start, mode: "auto", assetIds: [] });
      await wait(status);
      const error = (await read()).pipeline.error;
      complete.mockResolvedValueOnce(
        calls({ name: "reply", args: { message: "The job stopped." } })
      );
      await send("What happened?");
      await wait(status);
      expect(complete.mock.calls.at(-1)?.[0]).toContain(String(error));
      expect((await read()).pipeline.error).toBe(error);
      expect(scripts.resumePlan).not.toHaveBeenCalled();
      expect(scripts.cancelPlan).not.toHaveBeenCalled();
      scripts.getPlan
        .mockResolvedValueOnce({ status: status.toUpperCase() })
        .mockResolvedValue({ status: "COMPLETED" });
      complete.mockResolvedValueOnce(
        calls({ name: "retry", args: { summary: "Retrying." } })
      );
      await send("Retry");
      await wait("done");
      expect(scripts.resumePlan).toHaveBeenCalledOnce();
    }
  );

  it("replans a corrected failed Scene only after explicit retry", async () => {
    const { service, scripts, wait, send, complete } = fixture();
    scripts.generateStoryShots.mockResolvedValueOnce({
      plan_id: "failed-video"
    });
    scripts.getPlan
      .mockResolvedValueOnce({ status: "COMPLETED" })
      .mockResolvedValueOnce({ status: "COMPLETED" })
      .mockResolvedValue({ status: "FAILED" });
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await wait("failed");
    complete.mockResolvedValueOnce(calls(sceneEdit("Rome")));
    await send("Set Scene 1 in Rome");
    await wait("failed");
    expect(scripts.cancelPlan).toHaveBeenCalledWith("failed-video");
    expect(scripts.generateStoryShots).toHaveBeenCalledOnce();
    scripts.getPlan.mockResolvedValue({ status: "COMPLETED" });
    await service.request({ action: "retry", projectId: "local" });
    await wait("done");
    expect(scripts.generateStoryShots).toHaveBeenCalledTimes(2);
    expect(scripts.resumePlan).not.toHaveBeenCalled();
  });

  it("passes the original image as a reference when unlocking an applied upload", async () => {
    const { service, scripts, wait, send, complete, cat } = fixture();
    await service.request({ ...start, assetIds: ["photo"] });
    await wait("awaiting_go_ahead");
    await service.request({
      action: "image",
      projectId: "local",
      assetId: "photo",
      job: "use_as_is",
      subject: "Cat"
    });
    Object.assign(cat, {
      effective_asset_id: "photo",
      effective_source: "upload"
    });
    await service.request({ action: "continue", projectId: "local" });
    await wait("awaiting_approval");
    expect(scripts.generateStorySheets).not.toHaveBeenCalled();
    complete.mockResolvedValueOnce(
      calls({
        name: "edit_asset",
        args: {
          name: "Cat",
          keep: false,
          prompt: "Orange cat",
          summary: "Redrawing."
        }
      })
    );
    await send("Yes, redraw my cat in orange");
    await wait("awaiting_approval");
    expect(scripts.commitStoryEdit.mock.calls[0][1][0]).toMatchObject({
      reference_asset_ids: ["photo"]
    });
    expect(scripts.generateStorySheets).toHaveBeenCalledWith(
      expect.objectContaining({ tokens: ["cat"], redrawUploads: ["cat"] })
    );
  });

  it.each(["16:9", "1:1", "4:3", "3:4"])(
    "keeps uncropped %s framing throughout generation",
    async (aspect) => {
      const { service, scripts, wait, complete } = fixture();
      await service.request({
        ...start,
        assetIds: [],
        settings: { render_aspect: aspect, crop_aspect: null }
      });
      await wait("awaiting_go_ahead");
      expect(complete.mock.calls[0][0]).toContain(aspect);
      await service.request({ action: "continue", projectId: "local" });
      await wait("awaiting_approval");
      await service.request({ action: "approve", projectId: "local" });
      await wait("done");
      expect(scripts.cast).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          shots: expect.arrayContaining([
            expect.objectContaining({
              camera: expect.objectContaining({ vertical_crop: false })
            })
          ])
        })
      );
      expect(scripts.generateStoryShots).toHaveBeenCalledWith(
        expect.objectContaining({
          videoSettings: expect.objectContaining({
            vertical_crop: false,
            crop_kept_percent: undefined
          })
        })
      );
      expect(scripts.exportCut).toHaveBeenCalledWith(
        expect.objectContaining({
          storyFinish: expect.objectContaining({ vertical: false })
        })
      );
    }
  );

  it("draws each picture from the three style images that fit it and says which", async () => {
    const { service, scripts, complete, wait, project } = fixture();
    const styleImageIds = ["s1", "s2", "s3", "s4", "s5"];
    await service.request({
      ...start,
      mode: "auto",
      assetIds: styleImageIds
    });
    await wait("done");
    scripts.update.mockClear();
    const story = project.settings.local_story as {
      status: string;
      stage: string;
      images: Record<string, unknown>[];
    };
    Object.assign(story, {
      status: "paused",
      stage: "images",
      stop: undefined
    });
    story.images = story.images.map((entry) => ({
      ...entry,
      job: "style",
      applied: false
    }));
    complete.mockResolvedValueOnce(
      JSON.stringify({
        picks: [
          { token: "cat", asset_ids: ["s5", "s2", "unknown", "s2", "s4", "s1"] }
        ]
      })
    );
    await service.request({ action: "retry", projectId: "local" });
    await wait("done");

    expect(scripts.update).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: "edit-sheet",
        payload: expect.objectContaining({
          token: "cat",
          reference_asset_ids: ["s5", "s2", "s4"]
        })
      })
    );
    const messages = ShortChatMessagesSchema.parse(
      await service.request({ action: "chat", projectId: "local" })
    );
    expect(messages.map((entry) => entry.local_feedback)).toContainEqual({
      code: "stylePicksWithUnused",
      styleImageCount: 5,
      styleImagesPerPicture: 3,
      picks: "- Cat: 5, 2, 4",
      unusedImages: "1, 3"
    });
  });

  it("reads the last 40 chat messages when it answers", async () => {
    const { service, complete, send, wait, project } = fixture();
    await service.request({ ...start, assetIds: [] });
    await wait("awaiting_go_ahead");
    const story = project.settings.local_story as { messages: object[] };
    story.messages = Array.from({ length: 50 }, (_, index) => ({
      id: `earlier-${index}`,
      role: "user",
      content: `earlier message ${index};`,
      status: "COMPLETED",
      attachments: []
    }));
    complete.mockResolvedValueOnce(
      calls({ name: "reply", args: { text: "Yes" } })
    );
    complete.mockClear();
    await send("Is it ready?");
    await wait("awaiting_go_ahead");
    const prompt = String(complete.mock.calls[0]?.[0]);
    expect(prompt).toContain("earlier message 10;");
    expect(prompt).not.toContain("earlier message 9;");
  });

  it("never promises an Add subtitles button that the desktop does not have", () => {
    expect(localStoryPrompts.chat).toContain("in a video editor");
    expect(localStoryPrompts.chat).not.toContain("Add subtitles");
  });

  it("skips the summary for pasted scripts, extracts essentials and retains the picture gate", async () => {
    const { service, wait, complete, scripts, read } = fixture();
    complete.mockResolvedValueOnce(
      JSON.stringify({ exchanges: [], events: [] })
    );
    await service.request({
      ...start,
      assetIds: [],
      prompt: 'EXT. Pier — NIGHT\nANN: "Look out!"'
    });
    await wait("awaiting_approval");
    expect(complete.mock.calls[0][0]).toContain(prompts.essentials);
    expect(complete.mock.calls[1][0]).toContain('1. ANN: "Look out!"');
    expect(scripts.cast).toHaveBeenCalledWith(
      expect.objectContaining({ script: fixtureData.script }),
      fixtureData.casting
    );
    expect((await read()).arc).toEqual(fixtureData.plan.arc);
  });
  it("answers questions without rewriting the summary and only revises it when asked", async () => {
    const { service, wait, complete, read, send } = fixture();
    await service.request({ ...start, assetIds: [] });
    await wait("awaiting_go_ahead");
    complete.mockResolvedValueOnce(
      JSON.stringify({
        calls: [{ name: "reply", args: { message: "In Rome." } }]
      })
    );
    await send("Where is Cat?");
    await wait("awaiting_go_ahead");
    expect((await read()).stories).toHaveLength(1);
    complete.mockResolvedValueOnce(
      JSON.stringify({
        calls: [
          {
            name: "revise_story",
            args: { change: "Set it in Oslo", summary: "Changing the setting." }
          },
          { name: "approve_render", args: { summary: "Starting." } }
        ]
      })
    );
    await send("Move it to Oslo");
    await wait("awaiting_go_ahead");
    expect(complete.mock.calls.at(-1)?.[0]).toContain(
      "CHANGE:\nSet it in Oslo"
    );
    expect((await read()).stories).toHaveLength(2);
  });
  it("uses the same renderer contract at both manual stops, then runs local sheets, H3 and export", async () => {
    const { service, scripts, read, wait, complete } = fixture();
    await service.request({ ...start, assetIds: [] });
    await wait("awaiting_go_ahead");
    expect((await read()).story?.length_s).toBe(60);
    expect(complete.mock.calls[0][0]).toContain(prompts.story);
    expect(complete.mock.calls[0][0]).toContain(start.prompt);
    expect(complete.mock.calls[0][0]).not.toMatch(/\{(state|story_rules)\}/);
    expect(scripts.cast).not.toHaveBeenCalled();
    await service.request({ action: "continue", projectId: "local" });
    await wait("awaiting_approval");
    expect(scripts.generateStorySheets).toHaveBeenCalledWith(
      expect.objectContaining({ settings: { render_model: start.imageModel } })
    );
    expect(scripts.generateStoryShots).not.toHaveBeenCalled();
    await service.request({ action: "approve", projectId: "local" });
    await wait("done");
    expect(scripts.generateStoryShots).toHaveBeenCalledWith(
      expect.objectContaining({
        videoSettings: expect.objectContaining({ engine: "minimax_h3_local" })
      })
    );
    expect(scripts.exportCut).toHaveBeenCalledWith(
      expect.objectContaining({
        storyFinish: { vertical: true, shortEdge: 1080 }
      })
    );
    expect((await read()).final?.asset_id).toBe("film");
    expect(
      ShortChatMessagesSchema.parse(
        await service.request({ action: "chat", projectId: "local" })
      )
    ).toHaveLength(1);
  });
  it("submits a fresh job when the user retries a cancelled child", async () => {
    const { service, scripts, wait } = fixture();
    scripts.getPlan.mockResolvedValueOnce({ status: "CANCELLED" });
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await wait("failed");
    expect(scripts.cast).toHaveBeenCalledOnce();
    await service.request({ action: "retry", projectId: "local" });
    await wait("done");
    expect(scripts.cast).toHaveBeenCalledTimes(2);
    expect(scripts.resumePlan).not.toHaveBeenCalled();
  });
  it("stops before export if a job reports blocked Scenes alongside a plan", async () => {
    const { service, scripts, wait, read } = fixture();
    const partial = {
      plan_id: "partial",
      blocked: [
        {
          timeline_id: "scene",
          missing: [{ token: "cat", reason: "no image" }]
        }
      ]
    };
    scripts.generateStoryShots.mockResolvedValueOnce(partial);
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await wait("failed");
    expect(scripts.exportCut).not.toHaveBeenCalled();
    expect((await read()).scenes[0]).toMatchObject({
      status: "failed",
      error: "cat – no image"
    });
  });
  it("retries a failed offline model and completes auto mode", async () => {
    const { service, complete, wait } = fixture();
    complete.mockRejectedValueOnce(Error("offline model unavailable"));
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await wait("failed");
    await service.request({ action: "retry", projectId: "local" });
    await wait("done");
  });
  it("applies edits received while drawing the first picture before offering video approval", async () => {
    const { service, scripts, complete, read, wait, send, cat } = fixture();
    let finish!: () => void;
    scripts.generateStorySheets.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => {
            Object.assign(cat, {
              effective_asset_id: "first",
              images: [{ asset_id: "first", url: "cat.png" }]
            });
            resolve({ plan_id: "pictures" });
          };
        })
    );
    await service.request({ ...start, assetIds: [] });
    await wait("awaiting_go_ahead");
    await service.request({ action: "continue", projectId: "local" });
    await vi.waitFor(() =>
      expect(scripts.generateStorySheets).toHaveBeenCalledOnce()
    );
    await send("Make Cat orange, have her jump and add subtitles.");
    expect(await read()).toMatchObject({
      queued_edits: 1,
      before_video_approval: true,
      approval: null
    });
    let apply!: () => void;
    complete.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          apply = () =>
            resolve(
              JSON.stringify({
                calls: [
                  {
                    name: "edit_asset",
                    args: {
                      name: "Cat",
                      prompt: "An orange cat",
                      summary: ""
                    }
                  },
                  {
                    name: "edit_scene",
                    args: {
                      scene: 1,
                      prompt: "Cat jumps.",
                      summary: ""
                    }
                  }
                ]
              })
            );
        })
    );
    finish();
    await vi.waitFor(() => expect(apply).toBeDefined());
    expect(await read()).toMatchObject({
      pipeline: { status: "running" },
      approval: null,
      scenes: [{ status: "waiting" }]
    });
    const prompt = complete.mock.calls.at(-1)?.[0];
    expect(prompt).toMatch(/strip the\s+caption part/);
    expect(prompt).toContain("Redraw free pictures immediately");
    expect(prompt).toContain("beforeVideoApproval");
    await send("Also give her a hat.");
    complete.mockResolvedValueOnce(
      JSON.stringify({
        calls: [
          {
            name: "edit_asset",
            args: {
              name: "Cat",
              prompt: "An orange cat in a hat",
              summary: "Adding a hat."
            }
          }
        ]
      })
    );
    apply();
    await wait("awaiting_approval");
    const messages = ShortChatMessagesSchema.parse(
      await service.request({ action: "chat", projectId: "local" })
    );
    expect(messages.flatMap((m) => m.cards ?? [])).toEqual([
      {
        type: "asset",
        change: "edit_asset",
        token: "cat",
        before_asset_id: "first"
      }
    ]);
    expect(scripts.commitStoryEdit).toHaveBeenCalledTimes(2);
    expect(scripts.generateStorySheets).toHaveBeenCalledTimes(2);
    expect(scripts.generateStoryShots).not.toHaveBeenCalled();
    expect((await read()).queued_edits).toBe(0);
    await service.request({ action: "approve", projectId: "local" });
    await wait("done");
    expect(scripts.generateStoryShots).toHaveBeenCalledOnce();
  });
  it("accepts concurrent turns during video generation and applies them in order at the next checkpoint", async () => {
    const { service, scripts, complete, wait, send, read } = fixture();
    let release!: () => void;
    scripts.generateStoryShots.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = () => resolve({ plan_id: "video" });
        })
    );
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await vi.waitFor(() =>
      expect(scripts.generateStoryShots).toHaveBeenCalledOnce()
    );
    complete
      .mockResolvedValueOnce(
        JSON.stringify({
          calls: [
            {
              name: "edit_scene",
              args: { summary: "First", scene: 1, heading: "New" }
            }
          ]
        })
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          calls: [
            {
              name: "restore_scene_take",
              args: { summary: "Second", scene: 1, take: 1 }
            }
          ]
        })
      );
    await Promise.all([send("Change the heading"), send("Use take one")]);
    expect((await read()).queued_edits).toBe(2);
    expect(scripts.commitStoryEdit).not.toHaveBeenCalled();
    release();
    await wait("done");
    expect(
      scripts.commitStoryEdit.mock.calls.map((call) => call[1][0].type)
    ).toEqual(["edit_scene", "restore_scene_take"]);
    expect(scripts.generateStoryShots).toHaveBeenCalledOnce();
    expect((await read()).queued_edits).toBe(0);
    expect(scripts.exportCut).toHaveBeenCalledOnce();
  });

  it("persists a deferred request through a restart and applies it once after the requested stage", async () => {
    const { service, scripts, complete, wait, send, read, create } = fixture();
    await service.request({ ...start, assetIds: [] });
    await wait("awaiting_go_ahead");
    complete.mockResolvedValueOnce(
      JSON.stringify({
        calls: [
          {
            name: "remember_change",
            args: {
              after: "scenes",
              request: "Use take one",
              summary: "I'll remember."
            }
          }
        ]
      })
    );
    await send("When the video is ready, use the first take.");
    await wait("awaiting_go_ahead");
    expect((await read()).remembered_edits).toBe(1);
    const restarted = create();
    await restarted.request({ action: "continue", projectId: "local" });
    await vi.waitFor(async () =>
      expect((await read()).pipeline.status).toBe("awaiting_approval")
    );
    expect(scripts.commitStoryEdit).not.toHaveBeenCalled();
    complete.mockResolvedValueOnce(
      JSON.stringify({
        calls: [
          {
            name: "restore_scene_take",
            args: { summary: "Restored", scene: 1, take: 1 }
          }
        ]
      })
    );
    await restarted.request({ action: "approve", projectId: "local" });
    await wait("done");
    expect((await read()).remembered_edits).toBe(0);
    expect(scripts.commitStoryEdit).toHaveBeenCalledOnce();
    expect(complete.mock.calls.at(-1)?.[0]).toContain("Use take one");
    expect(scripts.generateStoryShots).toHaveBeenCalledOnce();
  });

  it("keeps a failed chat request for retry and never commits malformed model output", async () => {
    const { service, complete, scripts, send, wait, read, create } = fixture();
    await service.request({ ...start, mode: "auto", assetIds: [] });
    await wait("done");
    complete.mockRejectedValueOnce(Error("offline"));
    await send("Move it");
    await wait("failed");
    expect((await read()).queued_edits).toBe(1);
    complete.mockResolvedValueOnce(
      JSON.stringify({
        calls: [
          {
            name: "move_scene",
            args: { summary: "Moved", scene: 1, position: -5 }
          }
        ]
      })
    );
    await create().request({ action: "retry", projectId: "local" });
    await wait("done");
    expect((await read()).queued_edits).toBe(0);
    expect(scripts.commitStoryEdit).not.toHaveBeenCalled();
    expect(scripts.exportCut).toHaveBeenCalledOnce();
    const chat = ShortChatMessagesSchema.parse(
      await service.request({ action: "chat", projectId: "local" })
    );
    expect(chat.at(-1)).toMatchObject({
      role: "assistant",
      content: "",
      local_feedback: { code: "rephrase" }
    });
  });
  it("never silently chooses an unavailable local model or cloud when Qwen is missing", () => {
    expect(resolveStoryImages([], false)).toMatchObject({
      model: undefined,
      offerSetup: true
    });
    expect(resolveStoryImages([], true)).toMatchObject({
      model: undefined,
      offerSetup: true
    });
    expect(
      resolveStoryImages([], false, FREE_STORY_IMAGE_MODEL).model
    ).toBeUndefined();
    expect(resolveStoryImages([], true, FREE_STORY_IMAGE_MODEL).model).toBe(
      FREE_STORY_IMAGE_MODEL
    );
    expect(
      resolveStoryImages(["flux2_klein_4b_q8_local"], false)
    ).toMatchObject({ model: "flux2_klein_4b_q8_local", offerSetup: true });
    expect(resolveStoryImages([start.imageModel], true)).toMatchObject({
      model: start.imageModel,
      offerSetup: false
    });
  });
  it("hands a free image plan to the signed renderer, then runs video locally", async () => {
    const { service, scripts, wait, read } = fixture();
    const render = vi.fn();
    service.attachCloudSheets(render);
    await service.request({
      ...start,
      assetIds: [],
      imageModel: FREE_STORY_IMAGE_MODEL,
      mode: "auto"
    });
    await wait("done");
    expect(render).toHaveBeenCalledExactlyOnceWith("child");
    expect(scripts.generateStorySheets).toHaveBeenCalledWith(
      expect.objectContaining({
        settings: {
          render_model: FREE_STORY_IMAGE_MODEL,
          story_free_images: true
        }
      })
    );
    expect((await read()).local_image_model).toBe(FREE_STORY_IMAGE_MODEL);
    expect(scripts.generateStoryShots).toHaveBeenCalledWith(
      expect.objectContaining({
        videoSettings: expect.objectContaining({ engine: "minimax_h3_local" })
      })
    );
  });
  it("changes a saved Story image model at the manual gate", async () => {
    const { service, wait, read, create } = fixture();
    await service.request({ ...start, assetIds: [] });
    await wait("awaiting_go_ahead");
    await create().request({
      action: "image-model",
      projectId: "local",
      imageModel: FREE_STORY_IMAGE_MODEL
    });
    expect((await read()).local_image_model).toBe(FREE_STORY_IMAGE_MODEL);
    await expect(
      service.request({
        action: "image-model",
        projectId: "local",
        imageModel: "seedream_5_pro_t2i"
      })
    ).rejects.toThrow("Unsupported");
  });
  it("rejects cloud projects and paid cloud image models before starting", async () => {
    const { service, project, complete } = fixture();
    await expect(
      service.request({
        ...start,
        assetIds: [],
        imageModel: "gpt_image_2_6_t2i"
      })
    ).rejects.toThrow("local image model");
    project.origin = "cloud";
    await expect(service.request({ ...start, assetIds: [] })).rejects.toThrow(
      "not found"
    );
    expect(complete).not.toHaveBeenCalled();
  });
});
