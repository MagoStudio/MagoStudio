/* oxlint-disable eslint/no-magic-numbers -- shot durations and camera defaults from short_lean */
import { applySpeechFloor, pythonRound } from "../../vlm/dialogue";
import { CastingModel } from "../casting/castingModels";
import { PROMPTS_RESPONSE_SCHEMA } from "../casting/castingPrompts.generated";
import { slugifyName } from "../casting/castingTokens";
import { createQwenStructuredCall } from "../casting/qwenStructuredCall";
import {
  addTokenNames,
  applyIntExtFromSequences,
  buildRegistryContents,
  CastingCallError,
  finalizeAtomicShots,
  parseSequences
} from "../casting/scriptCasting";

import { rules } from "./contracts.generated";
import type { Complete, Plan, Row } from "./model";
import { norm, shotLines } from "./validate";

const sections = ["characters", "environments", "props", "crowds"] as const;
type Section = (typeof sections)[number];
type Entry = { section: Section; token: string };
const labelRE = /^(.*?)\s*\(([^)]+)\)\s*$/;
function registry(items: Plan["characters"]) {
  return addTokenNames(
    items.map((item) => {
      const label = item.name.split(":")[0].trim(),
        match = label.match(labelRE);
      const description = item.description.trim().replace(/\s+/g, " ");
      return {
        name: match?.[1] ?? label,
        alt: match?.[2] ?? "default",
        description,
        t2i_prompt: description,
        sequence_ids: []
      };
    })
  );
}
function entities(plan: Plan) {
  return {
    characters: registry(plan.characters),
    environments: registry(plan.environments),
    props: registry(plan.assets),
    crowds: registry(plan.crowds)
  };
}
export async function sheetPrompts(plan: Plan, run: Complete) {
  const { characters, environments, props, crowds } = entities(plan);
  try {
    return await createQwenStructuredCall(run)({
      contents: buildRegistryContents(
        characters,
        environments,
        props,
        true,
        crowds
      ),
      schema: PROMPTS_RESPONSE_SCHEMA,
      model: CastingModel.ScriptCastingPromptsResult,
      stepLabel: "lean cast prompts"
    });
  } catch (error) {
    if (error instanceof CastingCallError) return {};
    throw error;
  }
}

function takeTags(body: string, display: Map<string, Entry>) {
  const found: Record<Section, string[]> = {
    characters: [],
    environments: [],
    props: [],
    crowds: []
  };
  let text = norm(body);
  for (const label of [...display.keys()].sort((a, b) => b.length - a.length)) {
    const { section, token } = display.get(label)!;
    const re = new RegExp(
      "@" + escapeLabel(label) + "(?![\\p{L}\\p{N}_])",
      "gu"
    );
    if (re.test(text)) {
      found[section].push(token);
      text = text.replace(re, "");
    }
  }
  return { found, text };
}
const escapeLabel = (label: string) =>
  label.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&");
function spoken(raw: string) {
  const match = raw.match(/^(.+)\): "(.+)"\s*$/);
  if (!match) return [];
  let depth = 1;
  for (let i = match[1].length - 1; i >= 0; i--) {
    if (match[1][i] === ")") depth++;
    if (match[1][i] === "(" && --depth === 0)
      return [{ speaker: match[1].slice(0, i).trim(), line: match[2].trim() }];
  }
  return [];
}
const lookup = (map: Record<string, string>, key: string) =>
  Object.hasOwn(map, key) ? map[key] : "";
function draft(
  body: string,
  length: number,
  dialogue: ReturnType<typeof spoken>,
  display: Map<string, Entry>,
  members: Record<Section, string[]>
) {
  const { found, text } = takeTags(body, display);
  const parts = body.split(". "),
    head = parts
      .shift()!
      .split(",")
      .map((s) => s.trim());
  const size = lookup(rules.sizeWords, head[0]) || head[0].toLowerCase();
  const angle = lookup(rules.angles, head.at(-1)!);
  const move = parts.pop()!.replace(/\.+$/, "").toLowerCase();
  const movement = move === "static" ? "" : move;
  const action = parts.join(". ").replaceAll("@", "").replace(/\.+$/, "") + ".";
  const label = norm(dialogue[0]?.speaker ?? "");
  const speaker =
    display.get(label) ?? display.get(label.match(labelRE)?.[1] ?? "");
  if (
    speaker?.section === "characters" &&
    !found.characters.some(
      (t) => t.split("--")[0] === speaker.token.split("--")[0]
    )
  ) {
    found.characters.push(speaker.token);
    if (!members.characters.includes(speaker.token))
      members.characters.push(speaker.token);
  }
  if (!found.environments.length)
    found.environments = members.environments
      .filter((e) => !e.endsWith("--reverse"))
      .slice(0, 1);
  const left: string[] = [],
    right: string[] = [];
  for (const [name, { section, token }] of display) {
    if (section !== "characters") continue;
    const side = body
      .toLowerCase()
      .match(new RegExp("@" + escapeLabel(name) + "\\W+frame-(left|right)"));
    if (side) (side[1] === "left" ? left : right).push(token);
  }
  const facing = text.match(/(?:looks|facing|stares|faces) frame-(right|left)/);
  const moving = text.match(/frame-(?:left|right) to frame-(right|left)/);
  const beat =
    size === "extreme close-up" && !found.characters.length
      ? "insert_pov"
      : movement.includes("push")
        ? "push_in_emotional"
        : movement
          ? "continuous_multi_beat"
          : ["close-up", "medium close-up"].includes(size)
            ? "contained_reaction"
            : "physical_beat";
  return {
    action,
    video_prompt: action,
    ...found,
    needs_previous_frame: false,
    beat_type: beat,
    duration_short_s: pythonRound(length * 0.75, 2),
    duration_long_s: length,
    dialogue,
    camera: {
      framing: size + (angle ? ", " + angle : ""),
      movement,
      lens: lookup(rules.lens, size) || "35mm prime lens",
      from_script: !!movement,
      framing_from_script: true,
      screen_order: [...left, ...right],
      looking: facing ? "screen-" + facing[1] : "none",
      moving: moving ? "screen-" + moving[1] : "none",
      seen_from: "front"
    }
  };
}

// Restore script staging only for sequences that retained their exact shot count.
export function timeShots(script: string, shots: Row[], vertical = true) {
  for (const sequence of parseSequences(script)) {
    const lines = shotLines(sequence.text),
      group = shots.filter((s) => s.sequence_id === sequence.id);
    if (lines.length !== group.length) continue;
    group.forEach((s, i) => {
      const { body, start, end } = lines[i];
      const length = pythonRound(Math.max(0.5, end - start), 2);
      [s.duration_short_s, s.duration_long_s] = applySpeechFloor(
        length,
        length,
        s.dialogue as unknown[]
      );
      const action = (body.slice(body.indexOf(",") + 1) || body)
        .replaceAll("@", "")
        .trim()
        .replace(/\s+/g, " ");
      if (action) s.action = action;
      s.camera = { ...(s.camera as Row), vertical_crop: vertical };
    });
  }
}

export function leanCast(
  script: string,
  plan: Plan,
  prompts: Row,
  vertical = true
) {
  const cast = entities(plan);
  const display = new Map<string, Entry>();
  for (const section of sections) {
    const responses = (prompts[section] ?? []) as Row[];
    cast[section].forEach((e, i) => {
      e.t2i_prompt =
        responses.find((r) => r.index === i)?.t2i_prompt || e.description;
      if (section === "crowds") {
        const { size_estimate, density } = plan.crowds[i];
        Object.assign(e, { size_estimate, density });
      }
    });
  }
  const crowds = new Set(cast.crowds.map((e) => slugifyName(String(e.name))));
  cast.characters = cast.characters.filter(
    (e) => !crowds.has(slugifyName(String(e.name)))
  );
  for (const section of sections)
    for (const e of cast[section]) {
      const label =
        String(e.name) + (e.alt === "default" ? "" : " (" + e.alt + ")");
      display.set(norm(label), { section, token: String(e.token_name) });
    }
  const groups: Row[] = [];
  const sequences = parseSequences(script).map(({ text, ...sequence }) => {
    const { found } = takeTags(text, display);
    const place = display.get(
      norm(
        sequence.heading.slice(sequence.heading.indexOf(".") + 1).split("—")[0]
      )
    );
    if (place && !found.environments.includes(place.token))
      found.environments.unshift(place.token);
    const lines = text.split("\n"),
      shots = shotLines(text);
    const drafts = shots.map(({ body, start, end, n }) =>
      draft(
        body,
        end - start,
        spoken(
          lines[lines.findIndex((l) => l.startsWith("[Shot " + n + "]")) + 1] ??
            ""
        ),
        display,
        found
      )
    );
    groups.push({ sequence_id: sequence.id, shots: drafts });
    for (const section of sections)
      for (const e of cast[section])
        if (found[section].includes(String(e.token_name)))
          (e.sequence_ids as number[]).push(sequence.id);
    return {
      ...sequence,
      ...found,
      video_prompt: "",
      needs_previous_frame: false,
      camera: null,
      dialogue: [],
      stated_duration_s: shots.at(-1)?.end
    };
  });
  for (const section of sections)
    cast[section] = cast[section].filter(
      (e) => (e.sequence_ids as number[]).length
    );
  applyIntExtFromSequences(
    cast.environments,
    new Map(sequences.map((s) => [s.id, s]))
  );
  const shots = finalizeAtomicShots(groups, sequences, null, true);
  timeShots(script, shots, vertical);
  return {
    title: script.split("\n")[0].trim(),
    segmentation_source: "regex",
    shot_limit: null,
    sequences,
    ...cast,
    shots,
    generation_mode: "lean_from_script",
    ...(plan.style.trim() ? { visual_style: plan.style.trim() } : {})
  };
}
