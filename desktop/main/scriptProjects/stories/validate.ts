/* oxlint-disable eslint/no-magic-numbers -- thresholds from services/short_script.py */
import { speechSeconds, pythonRound } from "../../vlm/dialogue";
import { parseSequences } from "../casting/scriptCasting";

import { rules } from "./contracts.generated";
import type { Answer, Plan, Scene } from "./model";

export const limit = 13;
export const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
const base = (s: string) => norm(s.replace(/(\s*\([^)]*\))+\s*$/, ""));
const sec = (s: string) => Number(s.replace(",", "."));
const fmt = (n: number) => pythonRound(n, 2);
const eps = 0.05;
const lines = (s: string) =>
  [
    ...s.matchAll(/^\s*[^\s[\]][^:\n]*\([^)\n]*\)\s*:\s*["“](.+?)["”]\s*$/gm)
  ].map((m) => m[1]);
export const sourceLines = (s: string) =>
  [
    ...s.matchAll(
      /^\s*([A-Z][A-Z0-9 .'-]*?)\s*(?:\([^)\n]*\))?\s*:\s*["“](.+?)["”]\s*$/gm
    )
  ].map((m, i) => ({ id: i + 1, speaker: m[1].trim(), line: m[2].trim() }));
export const isScript = (s: string) =>
  parseSequences(s).length > 0 || sourceLines(s).length >= 2;
const bounds = (target: number) => [
  target <= limit ? 1 : 2,
  Math.max(4, Math.ceil(target / limit))
];
const patterns = Object.fromEntries(
  Object.entries(rules.patterns).map(([k, p]) => [k, new RegExp(p, "i")])
);
const sizes = Object.keys(rules.steps) as (keyof typeof rules.steps)[];
const sizeRE = new RegExp(
  sizes.map((k) => `(?<${k}>${rules.steps[k][0]})`).join("|"),
  "i"
);
function sizeOf(body: string) {
  const groups = body
    .trim()
    .split(/(?<=\.)\s/, 1)[0]
    .match(sizeRE)?.groups;
  return sizes.find((k) => groups?.[k]);
}
export function shotLines(text: string) {
  const matches = [
    ...text.matchAll(
      /^\s*\[Shot\s+(\d+)\]\s*\(\s*(\d+(?:[.,]\d+)?)\s*s?\s*[-–—]\s*(\d+(?:[.,]\d+)?)\s*s?\s*\)(.*)$/gim
    )
  ];
  return matches.map((m, i) => ({
    n: m[1],
    start: sec(m[2]),
    end: sec(m[3]),
    body: m[4].trim(),
    size: sizeOf(m[4]),
    spoken: lines(text.slice(m.index! + m[0].length, matches[i + 1]?.index))
  }));
}
function header(script: string) {
  const names = new Map<string, { name: string; section: string }>();
  let section = "";
  for (const line of script.split("\n")) {
    const heading = line.match(
      /^\s*(Environments|Characters|Crowds|Assets|Props)\s*:\s*$/i
    );
    const entry = line.match(/^\s*[-*•]\s*([^:]+?)\s*:/);
    if (heading) section = heading[1].toLowerCase().replace("props", "assets");
    else if (entry && section)
      names.set(norm(entry[1]), { name: entry[1].trim(), section });
    else if (line.trim() && !entry) section = "";
  }
  const sorted = [...names.keys()].sort((a, b) => b.length - a.length);
  function tags(text: string) {
    const found = new Set<string>(),
      unknown: string[] = [];
    for (const match of text.matchAll(/@/g)) {
      const rest = text.slice(match.index! + 1).replace(/\s+/g, " ");
      const name = sorted.find((n) => rest.toLowerCase().startsWith(n));
      if (name) found.add(name);
      else unknown.push("@" + rest.trim().split(" ").slice(0, 3).join(" "));
    }
    const inSection = (section: string) =>
      [...found].filter((n) => names.get(n)?.section === section);
    return {
      unknown,
      people: new Set(inSection("characters").map(base)).size,
      assets: inSection("assets").length,
      places: inSection("environments")
    };
  }
  return { names, tags };
}

export function validateScript(
  script: string,
  target: number,
  vertical = true
) {
  const sequences = parseSequences(script);
  if (!sequences.length)
    return [
      'No scene headings found; every scene must start with an INT./EXT. slugline such as "INT. KITCHEN — NIGHT".'
    ];
  const { names, tags } = header(
    script.slice(0, script.indexOf(sequences[0].heading))
  );
  const errors: string[] = [];
  if (![...names.values()].some((e) => e.section === "environments"))
    errors.push("The header has no Environments list.");
  const [low, high] = bounds(target);
  if (sequences.length < low || sequences.length > high)
    errors.push(
      `The script has ${sequences.length} scenes; it needs ${low} to ${high}.`
    );
  const places = new Map<string, number>();
  let total = 0,
    lastSize;
  for (const { text, id, heading } of sequences) {
    const label = "Scene " + id,
      shots = shotLines(text);
    lastSize = shots.at(-1)?.size;
    let duration = 0,
      previous;
    if (!shots.length) errors.push(label + " has no [Shot n] (a-bs) lines.");
    for (const { n, start, end, size } of shots) {
      const shot = label + ", Shot " + n;
      if (Math.abs(start - duration) > eps)
        errors.push(
          `${shot} starts at ${fmt(start)}s but the previous shot ends at ${fmt(duration)}s; timecodes must be contiguous from 0.`
        );
      if (end <= start) errors.push(shot + " has a zero or negative length.");
      if (vertical && (size === "WS" || size === "EWS"))
        errors.push(
          `${shot} is a ${size}; wide and extreme wide shots do not survive the vertical crop, use a full shot or closer.`
        );
      if (
        size &&
        previous &&
        Math.abs(rules.steps[size][1] - rules.steps[previous][1]) < 2
      )
        errors.push(
          `${shot} is ${size} right after ${previous}; consecutive shots must be at least 2 sizes apart.`
        );
      duration = Math.max(duration, end);
      previous = size ?? previous;
    }
    for (const { n, start, end, spoken } of shots) {
      const need = speechSeconds(spoken.map((line) => ({ line })));
      if (spoken.length && end - start + eps < need)
        errors.push(
          `${label}, Shot ${n} lasts ${fmt(end - start)}s but its line takes about ${fmt(need)}s to say; lengthen the shot to at least ${Math.ceil(need * 2) / 2}s or shorten the line.`
        );
    }
    for (const { n, body, size } of shots) {
      const { people } = tags(body);
      if (people < 2) continue;
      const shot = label + ", Shot " + n;
      if (!patterns.FRAME_SIDE_RE.test(body))
        errors.push(
          `${shot} shows ${people} characters but does not say who is frame-left and who is frame-right.`
        );
      if (!vertical || patterns.TWO_SHOT_COMPOSITION_RE.test(body)) continue;
      if (
        (size === "MLS" || size === "FS") &&
        !patterns.CLOSE_TOGETHER_RE.test(body)
      )
        errors.push(
          `${shot} frames ${people} people in a ${size} without keeping them together: in the vertical crop they must stand close together (touching, hand in hand) in the middle of the frame, or use depth (one in the foreground).`
        );
      if (size && rules.steps[size][1] <= 3)
        errors.push(
          `${shot} frames ${people} people in a ${size} without saying how they fit the vertical crop: make it over-the-shoulder, a depth shot (one in the foreground, one behind) or a tight profile two-shot with faces almost touching.`
        );
    }
    const moves = shots.filter((s) =>
      patterns.CAMERA_MOVE_RE.test(
        s.body
          .replace(/[. ]+$/, "")
          .split(".")
          .at(-1)!
      )
    );
    if (moves.length > 1)
      errors.push(
        `${label} moves the camera in shots ${moves.map((s) => s.n).join(", ")}; at most 1 shot per scene moves, the others are static.`
      );
    for (const { n, body } of shots) {
      const bad = body.match(patterns.FORBIDDEN_CAMERA_RE);
      if (bad)
        errors.push(
          `${label}, Shot ${n} uses "${bad[0]}"; allowed moves are static, slow push-in, pull-back, pan, tilt and tracking alongside, and angles eye level, slightly low or high, over-the-shoulder or profile.`
        );
      if (!patterns.CAMERA_PLACE_RE.test(body))
        errors.push(
          `${label}, Shot ${n} does not say where the camera is and which way it faces ("camera by the rail facing the doorway").`
        );
    }
    const kind = text
      .trim()
      .match(/^(dialogue|action) scene\b/i)?.[1]
      .toLowerCase();
    if (kind !== "action" && kind !== "dialogue")
      errors.push(
        label +
          '\'s paragraph must start with "Dialogue scene." or "Action scene.".'
      );
    else {
      const rule = rules.scene[kind];
      if (shots.length > rule.max_shots)
        errors.push(
          `${label} is a ${kind} scene with ${shots.length} shots; at most ${rule.max_shots}.`
        );
      for (const { n, start, end, spoken } of shots) {
        if (spoken.length || (id === 1 && end <= 3 + eps)) continue;
        if (
          end - start + eps < rule.silent_min_s ||
          end - start - eps > rule.silent_max_s
        )
          errors.push(
            `${label}, Shot ${n} lasts ${fmt(end - start)}s; a silent shot in a ${kind} scene lasts ${rule.silent_min_s} to ${rule.silent_max_s}s.`
          );
      }
      const full = shots.filter(
        (s) => s.size === "MLS" || s.size === "FS"
      ).length;
      if (rule.max_full_shots && full > rule.max_full_shots)
        errors.push(
          `${label} is a dialogue scene with ${full} full / medium long shots; at most ${rule.max_full_shots}: stay on the speakers.`
        );
    }
    total += duration;
    if (duration > limit + eps)
      errors.push(
        `${label} lasts ${fmt(duration)}s; a scene is at most ${limit}s.`
      );
    const location = norm(
      heading.replace(/^\S+\s+/, "").replace(/\s+[—–-]\s+[^—–-]*$/, "")
    );
    const place = base(location);
    if (names.get(location)?.section !== "environments")
      errors.push(
        `${label}'s heading "${heading}" must name exactly one environment from the Environments list.`
      );
    else if (places.has(place))
      errors.push(
        `${label} reuses the environment of Scene ${places.get(place)}; each environment belongs to one scene.`
      );
    else places.set(place, id);
    const all = tags(text);
    for (const tag of all.unknown)
      errors.push(`${label} tags ${tag}, which is not in the header lists.`);
    const stray = all.places
      .filter((p) => base(p) !== place)
      .map((p) => names.get(p)!.name)
      .sort();
    if (stray.length)
      errors.push(
        `${label} shows other environments (${stray.join(", ")}); a scene uses only its own environment, its versions and its (Reverse) view.`
      );
    if (all.people > 3)
      errors.push(
        `${label} has ${all.people} characters; at most 3 per scene.`
      );
    if (all.assets > 2)
      errors.push(`${label} uses ${all.assets} assets; at most 2 per scene.`);
  }
  if (Math.abs(total - target) > 5)
    errors.push(
      `The shots add up to ${fmt(total)}s; the target is ${target}s (±5s).`
    );
  if (lastSize && rules.steps[lastSize][1] > 2)
    errors.push(
      `The last shot is a ${lastSize}; the video ends on its climax, so the last shot is a close shot (ECU, CU or MCU) of the peak moment, with nothing after it.`
    );
  return errors;
}

const words = (s: string) =>
  s.toLowerCase().match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)?/gu) ?? [];
function overlap(spoken: string[], source: string[], min = 0) {
  const pool = [...source];
  let count = 0;
  for (const w of spoken) {
    const i = pool.indexOf(w);
    if (i >= 0) {
      pool.splice(i, 1);
      count++;
    }
  }
  return count > 0 && count / spoken.length >= 0.7 && count >= min;
}
function coreMatch(line: string[], core: string[], minimum = 0) {
  return overlap(line, core, Math.max(minimum, core.length * 0.25));
}
type Essentials = Answer<"essentials"> | undefined;
export function check(
  script: string,
  target: number,
  arc: Plan["arc"],
  source: string,
  essentials: Essentials,
  vertical = true
) {
  const errors = validateScript(script, target, vertical);
  const incident = arc.inciting_incident.match(patterns.ARC_TIME_RE),
    climax = arc.climax.match(patterns.ARC_TIME_RE);
  const latest = pythonRound(target * 0.2);
  if (incident && sec(incident[1]) > latest)
    errors.push(
      `The inciting incident starts at ${sec(incident[1])}s; it must start by ${latest}s. Compress everything before it into the hook (3 or 4 shots).`
    );
  if (climax && sec(climax[2] || climax[1]) < target - 5)
    errors.push(
      `The climax ends at ${sec(climax[2] || climax[1])}s but the video runs to about ${target}s; the climax is the last beat, with nothing after it.`
    );
  if (!essentials) return errors;
  const original = sourceLines(source).map((l) => words(l.line));
  const spoken = lines(script);
  for (const line of spoken)
    if (
      original.length &&
      words(line).length &&
      !original.some((s) => overlap(words(line), s))
    )
      errors.push(
        `The line "${line}" is not in the source script. Use only the script's own lines (you may cut words, never add or reword).`
      );
  for (const { why, lines: required } of essentials.exchanges)
    for (const l of required) {
      const core = words(l.line);
      if (
        l.core &&
        core.length &&
        !spoken.some((s) => coreMatch(words(s), core, Math.min(2, core.length)))
      )
        errors.push(
          `The essential line ${l.speaker}: "${l.line}" is missing (${why}). Keep it, shortened if needed; to make room, cut action beats, walking and transitions instead.`
        );
    }
  return errors;
}

export function planErrors(
  plan: Plan,
  target: number,
  lines: ReturnType<typeof sourceLines>,
  essentials: Essentials
) {
  const errors: string[] = [];
  const places = new Map<string, number>(),
    byWord = new Map<string, number[]>();
  plan.scenes.forEach(({ environment }, i) => {
    const p = base(environment);
    if (!plan.environments.some((e) => base(e.name) === p))
      errors.push(
        `Scene ${i + 1}'s environment "${environment}" is not in the environments list.`
      );
    if (places.has(p))
      errors.push(
        `Scenes ${places.get(p)} and ${i + 1} use the same environment (${environment}); each environment belongs to one scene.`
      );
    else places.set(p, i + 1);
  });
  for (const [place, n] of places) {
    const word = place.match(/\p{L}+/u)?.[0];
    if (word && word.length >= 4)
      byWord.set(word, [...(byWord.get(word) ?? []), n]);
  }
  for (const [word, n] of byWord)
    if (n.length > 1)
      errors.push(
        `Scenes ${n.join(" and ")} look like parts of one place (${word}); one place is one environment: merge them into one scene, or make them different places.`
      );
  plan.scenes.forEach(({ line_ids }, i) => {
    const said = line_ids.map((id) => lines[id - 1]).filter(Boolean);
    const need =
      said.reduce(
        (s, l) => s + Math.ceil(speechSeconds([l]) * 2 - 1e-9) / 2,
        0
      ) +
      2 * Math.ceil(said.length / 2);
    if (need > limit)
      errors.push(
        `Scene ${i + 1}'s lines need about ${need} s with their reactions; a scene is at most ${limit} s. Move some of its lines to the next scene, in order, or cut lines that are not CORE.`
      );
  });
  const [low, high] = bounds(target);
  if (plan.scenes.length < low || plan.scenes.length > high)
    errors.push(
      `The plan has ${plan.scenes.length} scenes; it needs ${low} to ${high}.`
    );
  const total = plan.scenes.reduce((s, p) => s + p.length_s, 0);
  if (Math.abs(total - target) > 5)
    errors.push(
      `The scenes add up to ${total} s; the target is ${target} s (±5 s).`
    );
  const used = new Set(plan.scenes.flatMap((p) => p.line_ids));
  for (const exchange of essentials?.exchanges ?? [])
    for (const l of exchange.lines) {
      const matches = lines.filter((s) =>
        coreMatch(words(s.line), words(l.line))
      );
      if (l.core && matches.length && !matches.some((m) => used.has(m.id)))
        errors.push(
          `The essential line ${l.speaker}: "${l.line}" (SOURCE LINES ${matches[0].id}) is in no scene's line_ids; keep it.`
        );
    }
  return errors;
}
export function lineErrors(plan: Plan, written: Scene[]) {
  const errors: string[] = [];
  written.forEach(({ shots }, i) => {
    const assigned = plan.scenes[i].line_ids;
    const said = shots.flatMap((s) =>
      s.dialogue?.line ? [s.dialogue.line_id] : []
    );
    const missing = assigned.filter((id) => !said.includes(id));
    if (missing.length)
      errors.push(
        `Scene ${i + 1} leaves out SOURCE LINES [${missing.join(", ")}]: say every line the plan gives this scene, in order, each in its own shot.`
      );
    else if (
      String(said.filter((id) => assigned.includes(id))) !== String(assigned)
    )
      errors.push(
        `Scene ${i + 1} says its SOURCE LINES out of order; the plan's order is [${assigned.join(", ")}].`
      );
  });
  return errors;
}
