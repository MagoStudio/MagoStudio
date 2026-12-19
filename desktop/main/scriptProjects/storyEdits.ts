import { randomUUID } from "node:crypto";

import { z } from "zod";

import type { LocalStoryFeedback } from "../../shared/localStoryFeedback";

import {
  applyShotEdit,
  validateAddedShot,
  validateShotEdit
} from "./casting/editShot";
import { listCastCharacterTokens } from "./casting/untaggedSpeakers";
import { emptyCutShotEntry } from "./shots/projectCutView";
import {
  insertManualShot,
  isShotOutOfCut,
  placeShot,
  shotsInProjectOrder
} from "./shots/shotOrder";
import { resolveCutShot, shotPinError } from "./shots/shotPin";
import { MAX_VISUAL_STYLE_LENGTH } from "./visualStyle";

type Row = Record<string, unknown>;
const rows = (items: unknown): Row[] =>
  Array.isArray(items) ? items.filter((x) => x && typeof x === "object") : [];
const MIN_SCENE_SECONDS = 5;
const MAX_SCENE_SECONDS = 15;
const MAX_LAYER_NAME_LENGTH = 200;
const MAX_ACTIONS_PER_TURN = 64;
const text = z.string().trim().min(1);
const number = z.number().int().positive();
const fields = {
  heading: text.optional(),
  video_prompt: text.optional(),
  duration_s: z
    .number()
    .min(MIN_SCENE_SECONDS)
    .max(MAX_SCENE_SECONDS)
    .optional(),
  dialogue: z
    .array(
      z.object({
        speaker: text.optional(),
        speaker_token: text.optional(),
        line: text
      })
    )
    .optional(),
  tags: z
    .object({
      characters: z.array(text).optional(),
      environments: z.array(text).optional(),
      props: z.array(text).optional()
    })
    .strict()
    .optional()
};
const action = z.discriminatedUnion("type", [
  z
    .object({ type: z.literal("edit_scene"), scene: number, ...fields })
    .strict(),
  z
    .object({
      type: z.literal("add_scene"),
      position: number.optional(),
      ...fields,
      video_prompt: text
    })
    .strict(),
  z
    .object({
      type: z.literal("restore_hidden"),
      hidden_scene: number,
      position: number.optional()
    })
    .strict(),
  z.object({ type: z.literal("reroll_scene"), scene: number }).strict(),
  z
    .object({ type: z.literal("tag_asset"), scene: number, token: text })
    .strict(),
  z.object({ type: z.literal("remove_scene"), scene: number }).strict(),
  z
    .object({ type: z.literal("move_scene"), scene: number, position: number })
    .strict(),
  z
    .object({
      type: z.literal("add_asset"),
      kind: z.enum(["character", "environment", "prop"]),
      token: text.regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/),
      name: text.max(MAX_LAYER_NAME_LENGTH),
      image_prompt: text
    })
    .strict(),
  z
    .object({
      type: z.literal("edit_asset"),
      token: text,
      image_prompt: text.optional(),
      new_name: text.max(MAX_LAYER_NAME_LENGTH).optional(),
      enabled: z.boolean().optional(),
      keep: z.boolean().optional(),
      reference_asset_ids: z.array(text).optional(),
      reference_instruction: text.optional()
    })
    .strict(),
  z
    .object({
      type: z.literal("restore_scene_take"),
      scene: number,
      take: number
    })
    .strict(),
  z
    .object({
      type: z.literal("restore_asset_version"),
      token: text,
      version: number
    })
    .strict(),
  z
    .object({
      type: z.literal("change_style"),
      style: z.string().trim().max(MAX_VISUAL_STYLE_LENGTH)
    })
    .strict()
]);

export const Reminder = z.object({
  after: z.enum(["cast", "images", "scenes"]),
  instruction: text
});
export const StoryChanges = z.object({
  reply: z.string().trim(),
  actions: z.array(action).max(MAX_ACTIONS_PER_TURN),
  remember: z.array(Reminder).optional()
});
export class StoryEditError extends Error {
  constructor(
    readonly feedback: LocalStoryFeedback,
    diagnostic?: string
  ) {
    super(diagnostic ?? feedback.code);
  }
}
export type StoryAction = z.infer<typeof action>;
export type StoryEditResult = {
  images: string[];
  restoredImages: string[];
  restoredScenes: string[];
  editedScenes: string[];
  reroll?: string[];
  style?: string;
};
export const visibleStoryShots = (state: Row) =>
  shotsInProjectOrder(rows(state.shots)).filter((x) => !isShotOutOfCut(x));
const takes = (clip?: Row) =>
  rows(clip?.versions).filter((v) => v.ready === true && v.asset_id);
const images = (key: Row) =>
  rows(key.images).filter((v) => v.asset_id && v.url);
export function storyEditContext(state: Row, cut: Row) {
  return {
    style: state.visual_style,
    hidden: shotsInProjectOrder(rows(state.shots))
      .filter((x) => x.hidden && !x.dropped)
      .map((shot, i) => ({
        hidden_scene: i + 1,
        heading: shot.heading,
        video_prompt: shot.video_prompt
      })),
    scenes: visibleStoryShots(state).map((shot, i) => {
      const clip = rows(cut.shots).find(
        (x) => x.timeline_id === shot.timeline_id
      );
      const versions = takes(clip);
      return {
        scene: i + 1,
        heading: shot.heading,
        video_prompt: shot.video_prompt,
        duration_s: shot.duration_s,
        dialogue: shot.dialogue,
        tags: shot.tags,
        locked: shot.locked,
        takes: versions.map((v, index) => ({
          take: index + 1,
          name: v.name,
          current: v.asset_id === clip?.asset_id
        }))
      };
    }),
    assets: rows(state.keys)
      .filter((k) => k.role !== "storyboard")
      .map((k) => ({
        enabled: k.enabled !== false,
        keep: k.story_keep === true,
        token: k.token,
        kind: k.kind,
        name: k.name,
        image_prompt: k.prompt,
        versions: images(k).map((v, index) => ({
          version: index + 1,
          name: v.name,
          current: v.asset_id === k.effective_asset_id
        }))
      }))
  };
}

export function storyShownCards(
  state: Row,
  show: string[],
  originalIds?: string[]
) {
  const cards: Row[] = [];
  if (!show.length) return cards;
  const sceneIds = visibleStoryShots(state).map((shot) =>
    String(shot.timeline_id)
  );
  const cast = rows(state.keys).filter(
    (k) => k.role !== "storyboard" && k.enabled !== false
  );
  for (const item of show) {
    const wanted = item.trim().toLowerCase();
    if (!wanted) continue;
    if (wanted === "story" || wanted === "script") {
      cards.push({ type: wanted, change: "show" });
      continue;
    }
    const scene = /^scene\s+(\d+)$/.exec(wanted);
    if (scene) {
      const timelineId = (originalIds ?? sceneIds)[Number(scene[1]) - 1];
      if (timelineId && sceneIds.includes(timelineId))
        cards.push({ type: "scene", change: "show", timeline_id: timelineId });
      continue;
    }
    const key = cast.find((k) =>
      [k.name, k.token].some(
        (value) =>
          typeof value === "string" && value.trim().toLowerCase() === wanted
      )
    );
    if (key)
      cards.push({
        type: "asset",
        change: "show",
        token: key.token,
        name: key.name
      });
  }
  return cards;
}

// Local chat runs at a stage boundary, so this snapshot includes any picture
// that was drawing when the user sent the message. Keep the original IDs even
// if this batch reorders Scenes or restores a different version.
export function storyChangeCards(
  state: Row,
  cut: Row,
  actions: StoryAction[],
  uploads: { subject: string; asset_id: string; job: string }[],
  result?: StoryEditResult
) {
  const keys = rows(state.keys);
  const sceneIds = visibleStoryShots(state).map((shot) =>
    String(shot.timeline_id)
  );
  const clips = rows(cut.shots);
  const filmed = clips.some((clip) => clip.asset_id);
  const assets = new Map<string, Row>();
  const scenes = new Map<string, Row>();
  const added = new Set(
    actions.flatMap((a) => (a.type === "add_asset" ? [a.token] : []))
  );
  const asset = (token: string, change: string, details: Row = {}) => {
    const key = keys.find((k) => k.token === token);
    if (!key?.effective_asset_id && !added.has(token)) return;
    if (!assets.has(token))
      assets.set(token, {
        type: "asset",
        change,
        token,
        before_asset_id: key?.effective_asset_id ?? null,
        ...details
      });
  };
  for (const upload of uploads)
    asset(upload.subject, "assign_upload", {
      source_asset_id: upload.asset_id,
      kept_as_uploaded: upload.job === "use_as_is"
    });
  for (const a of actions) {
    if (
      a.type === "add_asset" ||
      a.type === "restore_asset_version" ||
      (a.type === "edit_asset" &&
        (a.image_prompt || a.reference_asset_ids?.length))
    )
      asset(a.token, a.type);
    if (!filmed) continue;
    if (a.type === "add_scene") {
      for (const id of result?.editedScenes ?? [])
        if (!sceneIds.includes(id))
          scenes.set(id, {
            type: "scene",
            change: a.type,
            timeline_id: id,
            before_asset_id: null
          });
    }
    if (
      a.type === "restore_scene_take" ||
      a.type === "reroll_scene" ||
      (a.type === "edit_scene" &&
        (a.video_prompt || a.duration_s || a.tags || a.dialogue))
    ) {
      const id = sceneIds[a.scene - 1];
      if (id && !scenes.has(id))
        scenes.set(id, {
          type: "scene",
          change: a.type,
          timeline_id: id,
          before_asset_id:
            clips.find((clip) => clip.timeline_id === id)?.asset_id ?? null
        });
    }
  }
  return [...assets.values(), ...scenes.values()];
}

// Work on an isolated snapshot. Callers commit the entire batch with its chat
// response or discard it. Never re-resolve numbers after a move or removal.
export function applyStoryEdits(
  state: Row,
  cut: Row,
  scriptVersion: unknown,
  actions: StoryAction[]
): StoryEditResult {
  const keys = rows(state.keys),
    shots = shotsInProjectOrder(rows(state.shots)),
    clips = rows(cut.shots);
  state.keys = keys;
  state.shots = shots;
  cut.shots = clips;
  const original = visibleStoryShots(state);
  const hidden = shots.filter((x) => x.hidden && !x.dropped);
  const reroll = new Set<string>();
  const pictures = new Set<string>(),
    restoredImages = new Set<string>(),
    restoredScenes = new Set<string>(),
    editedScenes = new Set<string>();
  const tokens = () =>
    new Set(
      keys
        .filter((k) => k.enabled !== false && k.role !== "storyboard")
        .map((k) => String(k.token))
    );
  const position = (index: number | undefined, moving?: Row) => {
    const remaining = shots.filter((x) => x !== moving);
    const order = remaining.filter((x) => !isShotOutOfCut(x));
    if (index === undefined || index === order.length + 1)
      return remaining.length;
    if (index > order.length) throw new StoryEditError({ code: "position" });
    return remaining.indexOf(order[index - 1]);
  };
  let style: string | undefined;
  for (const a of actions) {
    if (a.type !== "add_asset") continue;
    if (keys.some((k) => k.token === a.token))
      throw new StoryEditError({ code: "duplicate", token: a.token });
    keys.push({
      token: a.token,
      name: a.name,
      kind: a.kind,
      prompt: a.image_prompt,
      description: null,
      seed_description: null,
      enabled: true,
      layer_id: randomUUID(),
      layer_order:
        Math.max(-1, ...keys.map((k) => Number(k.layer_order ?? 0))) + 1,
      selected_asset_id: null,
      effective_asset_id: null,
      effective_source: null,
      images: []
    });
    pictures.add(a.token);
  }
  for (const a of actions) {
    if (a.type === "add_asset") continue;
    if (a.type === "change_style") {
      style = a.style;
      state.visual_style = style;
      for (const token of tokens())
        if (!keys.some((k) => k.token === token && k.story_keep))
          pictures.add(token);
      continue;
    }
    if (a.type === "edit_asset" || a.type === "restore_asset_version") {
      const key = keys.find(
        (k) => k.token === a.token && k.role !== "storyboard"
      );
      if (!key)
        throw new StoryEditError({ code: "unknownToken", token: a.token });
      if (a.type === "edit_asset") {
        if (a.new_name) key.name = a.new_name;
        if (a.keep !== undefined) key.story_keep = a.keep;
        if (a.enabled !== undefined) {
          key.enabled = a.enabled;
          if (!a.enabled) {
            pictures.delete(a.token);
            for (const shot of shots) {
              const tags = shot.tags as Row | undefined;
              if (tags)
                for (const [group, list] of Object.entries(tags))
                  if (Array.isArray(list) && list.includes(a.token)) {
                    tags[group] = list.filter((t) => t !== a.token);
                    editedScenes.add(String(shot.timeline_id));
                  }
            }
          } else if (!key.effective_asset_id) pictures.add(a.token);
        }
        if (a.image_prompt) key.prompt = a.image_prompt;
        if (a.reference_asset_ids)
          key.reference_asset_ids = a.reference_asset_ids;
        if (a.reference_instruction)
          key.reference_instruction = a.reference_instruction;
        if (
          a.image_prompt ||
          a.reference_asset_ids ||
          a.reference_instruction
        ) {
          if (key.story_keep) throw new StoryEditError({ code: "unlock" });
          if (key.enabled !== false) pictures.add(a.token);
        }
      } else {
        const chosen = images(key)[a.version - 1];
        if (!chosen) throw new StoryEditError({ code: "imageVersion" });
        key.selected_asset_id = key.effective_asset_id = chosen.asset_id;
        key.effective_source = chosen.source;
        restoredImages.add(a.token);
        pictures.delete(a.token);
      }
      continue;
    }
    if (a.type === "add_scene") {
      const { type: _type, position: index, ...content } = a;
      const shotIndex = position(index);
      const fields = {
        ...content,
        duration_s: content.duration_s ?? MIN_SCENE_SECONDS,
        tags: content.tags ?? visibleStoryShots(state).at(-1)?.tags
      };
      if (
        !fields.tags ||
        !Object.values(fields.tags).some((x) => Array.isArray(x) && x.length)
      )
        throw new StoryEditError({ code: "castReference" });
      validateAddedShot(fields, tokens(), listCastCharacterTokens(keys));
      const { shot } = insertManualShot({
        shots,
        fields,
        shotIndex,
        scriptVersion
      });
      clips.push(emptyCutShotEntry(shot));
      editedScenes.add(String(shot.timeline_id));
      continue;
    }
    if (a.type === "restore_hidden") {
      const shot = hidden[a.hidden_scene - 1];
      if (!shot?.hidden || shot.locked)
        throw new StoryEditError({ code: "hiddenScene" });
      placeShot({
        shots,
        shot,
        shotIndex: a.position ? position(a.position, shot) : null,
        isShotHidden: false
      });
      continue;
    }
    const shot = original[a.scene - 1];
    if (!shot || shot.hidden)
      throw new StoryEditError({ code: "unavailable", scene: a.scene });
    if (shot.locked)
      throw new StoryEditError({ code: "locked", scene: a.scene });
    const id = String(shot.timeline_id);
    const clip = clips.find((c) => c.timeline_id === id);
    const editScene = (fields: Row) => {
      validateShotEdit(fields, {
        shot,
        taggableTokens: tokens(),
        castCharacterTokens: listCastCharacterTokens(keys),
        hasRenders: takes(clip).length > 0
      });
      applyShotEdit(shot, fields);
      if (Object.keys(fields).some((field) => field !== "heading")) {
        editedScenes.add(id);
        restoredScenes.delete(id);
      }
    };
    switch (a.type) {
      case "reroll_scene":
        reroll.add(id);
        editedScenes.add(id);
        restoredScenes.delete(id);
        if (clip) clip.pinned_asset_id = null;
        break;
      case "tag_asset": {
        const key = keys.find(
          (k) => k.token === a.token && k.enabled !== false
        );
        if (!key) throw new StoryEditError({ code: "unknownMember" });
        const group =
          key.kind === "character"
            ? "characters"
            : key.kind === "environment"
              ? "environments"
              : "props";
        const current = (shot.tags as Row | undefined)?.[group];
        editScene({
          tags: {
            [group]: [
              ...new Set([...(Array.isArray(current) ? current : []), a.token])
            ]
          }
        });
        break;
      }
      case "remove_scene":
      case "move_scene":
        placeShot({
          shots,
          shot,
          shotIndex:
            a.type === "move_scene" ? position(a.position, shot) : null,
          isShotHidden: a.type === "remove_scene" ? true : null
        });
        break;
      case "edit_scene": {
        const { type: _type, scene: _scene, ...fields } = a;
        editScene(fields);
        break;
      }
      case "restore_scene_take": {
        const take = takes(clip)[a.take - 1];
        if (
          !clip ||
          typeof take?.asset_id !== "string" ||
          shotPinError(clip, take.asset_id)
        )
          throw new StoryEditError({ code: "take" });
        clip.pinned_asset_id = take.asset_id;
        resolveCutShot(clip);
        restoredScenes.add(id);
        reroll.delete(id);
        break;
      }
    }
  }
  if (!visibleStoryShots(state).length)
    throw new StoryEditError({ code: "lastScene" });
  if (cut.export && actions.length) (cut.export as Row).stale = true;
  return {
    images: [...pictures],
    restoredImages: [...restoredImages],
    restoredScenes: [...restoredScenes],
    editedScenes: [...editedScenes],
    ...(reroll.size ? { reroll: [...reroll] } : {}),
    style
  };
}
