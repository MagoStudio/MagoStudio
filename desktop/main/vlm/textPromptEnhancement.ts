import type {
  LocalEnhancePromptInput,
  LocalScriptProjectSnapshot
} from "../../shared/contracts";
import {
  shotsInProjectOrder,
  isShotOutOfCut
} from "../scriptProjects/shots/shotOrder";

import { textOf } from "./dialogue";
import { PROMPT_ENHANCER_KONTEXT } from "./prompts/promptEnhancerKontext";
import { SOUNDTRACK } from "./prompts/textContracts.generated";
import { requestPromptText } from "./structuredText";

type Row = Record<string, unknown>;
const row = (value: unknown): Row =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Row)
    : {};
const rows = (value: unknown): Row[] =>
  Array.isArray(value) ? value.map(row) : [];
const positive = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
const HEADING_LIMIT = 120;
const MINUTE = 60;
const HALF_SECOND = 0.5;
// Python's round() breaks ties toward the nearest even second.
const seconds = (s: number) =>
  s % 1 === HALF_SECOND && Math.floor(s) % 2 === 0
    ? Math.floor(s)
    : Math.round(s);
const clock = (s: number) =>
  `${Math.floor(seconds(s) / MINUTE)}:${String(seconds(s) % MINUTE).padStart(2, "0")}`;
const clip = (value: unknown, limit: number) => {
  const text = textOf(value).trim().replace(/\s+/g, " ");
  const chars = Array.from(text);
  if (chars.length <= limit) return text;
  const cut = chars.slice(0, limit).join("");
  return cut.replace(/ [^ ]*$/, "") + "…";
};

const sceneDuration = (shot: Row, entry?: Row) => {
  const pinned = entry?.pinned_asset_id ?? entry?.asset_id;
  const version = pinned
    ? rows(entry?.versions).find((item) => item.asset_id === pinned)
    : undefined;
  const frames = positive(version?.frames);
  const fps = positive(version?.fps);
  return frames && fps
    ? frames / fps
    : positive(row(version?.input_settings).duration_s) ||
        positive(shot.duration_s);
};

export const filmContext = (
  snapshot: LocalScriptProjectSnapshot,
  durationSeconds?: number
) => {
  const cut = new Map(
    rows(snapshot.cut?.shots).map((entry) => [entry.timeline_id, entry])
  );
  const scenes = shotsInProjectOrder(rows(snapshot.state?.shots)).filter(
    (shot) => !isShotOutOfCut(shot)
  );
  let elapsed = 0;
  const lines: string[] = [];
  for (const [index, shot] of scenes.entries()) {
    const duration = sceneDuration(shot, cut.get(shot.timeline_id));
    if (index < SOUNDTRACK.sceneLimit) {
      const heading = clip(shot.heading, HEADING_LIMIT);
      const dialogue = rows(shot.dialogue).some((turn) =>
        textOf(turn.line).trim()
      );
      const action = clip(
        shot.action || shot.video_prompt,
        SOUNDTRACK.sceneChars
      );
      lines.push(
        `${index + 1}. ${clock(elapsed)}, ${seconds(duration)} s${heading ? ", " + heading : ""}; ${dialogue ? "people talk" : "no dialogue"}. ${action}`
      );
    }
    elapsed += duration;
  }
  if (lines.length) lines.unshift("Scenes, in order:");
  if (scenes.length > SOUNDTRACK.sceneLimit)
    lines.push(
      `…and ${scenes.length - SOUNDTRACK.sceneLimit} more scenes to the end.`
    );
  const total = positive(durationSeconds) || elapsed;
  lines.unshift(
    total
      ? `Film length: ${clock(total)} (${seconds(total)} s).`
      : "Film length: not known yet."
  );
  return lines.join("\n");
};

export const trimSoundtrackPrompt = (raw: string) => {
  const text = raw
    .trim()
    .replace(/^`+|`+$/g, "")
    .trim();
  const chars = Array.from(text);
  if (chars.length <= SOUNDTRACK.maxChars) return text;
  const cut = chars.slice(0, SOUNDTRACK.maxChars).join("");
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(".\n"));
  return (end > cut.length / 2 ? cut.slice(0, end + 1) : cut).trim();
};

export const enhanceLocalPrompt = async (
  input: LocalEnhancePromptInput,
  run: (prompt: string) => Promise<string>,
  getSnapshot: (id: string) => Promise<LocalScriptProjectSnapshot | null>
) => {
  let message: string;
  if (input.version === "soundtrack") {
    const snapshot = await getSnapshot(input.projectId);
    if (!snapshot?.state) throw new Error("Local project is unavailable");
    message = `${SOUNDTRACK.instructions}\n\n## The film\n${filmContext(snapshot, input.durationSeconds)}\n\n## The user's prompt\n${input.query.trim() || "(none: choose the music yourself)"}`;
  } else {
    message = `${PROMPT_ENHANCER_KONTEXT}\n\nUser prompt: ${input.query.trim()}`;
  }
  const text = await requestPromptText(run, message, "enhanced_prompt");
  const enhanced =
    input.version === "soundtrack" ? trimSoundtrackPrompt(text ?? "") : text;
  if (!enhanced) throw new Error("The selected text model returned no prompt");
  return { enhanced_prompt: enhanced };
};
