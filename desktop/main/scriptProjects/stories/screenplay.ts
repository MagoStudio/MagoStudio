/* oxlint-disable eslint/no-magic-numbers -- MiniMax timing and shot spacing from short_lean and short_parallel_writer */
import { speechSeconds, pythonRound } from "../../vlm/dialogue";

import { rules } from "./contracts.generated";
import type { Plan, Scene } from "./model";
import { limit } from "./validate";

type Shot = Scene["shots"][number];
const half = (n: number) => pythonRound(n * 2) / 2;
const up = (n: number) => Math.ceil(n * 2 - 1e-9) / 2;
const speech = (s: Shot) =>
  s.dialogue?.line.trim() ? speechSeconds([s.dialogue]) : 0;
const fmt = (n: number) => String(n).replace(".", ",");
const tag = (s: string) => "@" + s.trim().replace(/^@+/, "");
const compact = (s: string) => s.trim().replace(/\s+/g, " ");
const sizeOrder = Object.keys(rules.sizes) as Shot["size"][];

export function fitPlan(plan: Plan, target: number) {
  const scenes = plan.scenes.map((s) => ({
    ...s,
    length_s: Math.min(limit, s.length_s)
  }));
  const total = scenes.reduce((n, s) => n + s.length_s, 0);
  if (total && Math.abs(total - target) > 5)
    for (const s of scenes)
      s.length_s = Math.min(
        limit,
        Math.max(3, half((s.length_s * target) / total))
      );
  return { ...plan, scenes };
}
export function fitScene(plan: Plan["scenes"][number], scene: Scene) {
  const rule = rules.scene[plan.type],
    low = rule.silent_min_s || 0.5,
    high = rule.silent_max_s;
  const clamp = (n: number) => Math.min(high, Math.max(low, n));
  const shots = scene.shots.map((s) => ({ ...s }));
  const silent = shots.filter((s) => !s.dialogue?.line.trim());
  for (const shot of silent) shot.length_s = clamp(shot.length_s || 2);
  for (let i = 0; i < 40; i++) {
    const gap =
      plan.length_s -
      shots.reduce((n, s) => n + Math.max(s.length_s, speech(s)), 0);
    let room = silent.filter((s) =>
      gap > 0 ? s.length_s < high : s.length_s > low
    );
    if (Math.abs(gap) < 0.5 || !room.length) break;
    let step = gap / room.length;
    if (!half(Math.abs(step))) {
      room = room.slice(0, 1);
      step = gap > 0 ? 0.5 : -0.5;
    }
    for (const s of room) s.length_s = clamp(half(s.length_s + step));
  }
  return { ...scene, shots };
}

function prepare(shots: Shot[]) {
  let previous = -1,
    moved = false;
  const result = shots.map((s) => {
    let i = sizeOrder.indexOf(s.size);
    if (previous >= 0 && Math.abs(i - previous) < 2) {
      const direction = i >= previous ? 2 : -2;
      i = previous + direction;
      if (!sizeOrder[i]) i = previous - direction;
    }
    previous = i;
    const move = moved ? ("static" as const) : s.move;
    if (move !== "static") moved = true;
    return {
      ...s,
      move,
      size: sizeOrder[i],
      length_s: up(Math.max(0.5, s.length_s || 2, speech(s)))
    };
  });
  const silent = result.filter((s) => !s.dialogue?.line.trim());
  const total = (list: Shot[]) => list.reduce((sum, s) => sum + s.length_s, 0);
  const excess = total(result) - limit;
  if (excess > 0 && silent.length) {
    const ratio = Math.max(0, (total(silent) - excess) / total(silent));
    for (const s of silent)
      s.length_s = Math.max(1, Math.floor(s.length_s * ratio * 2) / 2);
  }
  return result;
}
function renderShot(
  s: Shot,
  i: number,
  start: number,
  voices: Map<string, string>
) {
  const camera = s.camera.replace(/^\s*camera\s+/i, "").trim();
  const composition =
    rules.composition[
      s.composition === "together" && sizeOrder.indexOf(s.size) <= 3
        ? "depth"
        : s.composition
    ];
  const sides =
    s.frame_left.trim() && s.frame_right.trim()
      ? `${tag(s.frame_left)} frame-left, ${tag(s.frame_right)} frame-right. `
      : "";
  const lower = s.action.toLowerCase();
  let prefix =
    composition &&
    !lower
      .replaceAll("-", " ")
      .includes(composition.split(",")[0].toLowerCase().replaceAll("-", " "))
      ? composition + ". "
      : "";
  if (
    s.composition === "single" &&
    /frame[- ](left|right)/.test(lower) &&
    !/centre|center/.test(lower)
  )
    prefix = "In the centre of frame. ";
  const angle =
    s.angle === "over-the-shoulder" && s.composition === "over_the_shoulder"
      ? "eye level"
      : s.angle;
  let line = `[Shot ${i + 1}] (${fmt(start)}-${fmt(start + s.length_s)}s) ${rules.sizes[s.size]}, camera ${camera}, ${angle}. ${prefix}${sides}${compact(s.action).replace(/\.+$/, "")}. ${rules.moves[s.move]}.`;
  if (s.dialogue?.line.trim()) {
    const speaker = s.dialogue.speaker.trim(),
      voice = (voices.get(speaker.toLowerCase()) || "natural voice")
        .trim()
        .replace(/\.+$/, "")
        .replace(/^./, (c) => c.toLowerCase());
    line += `\n${speaker.toUpperCase()} (${voice}): "${s.dialogue.line.trim()}"`;
  }
  return line;
}
export function planText(p: Plan) {
  const list = (items: Plan["characters"]) =>
    items.map((e) => "- " + e.name + ": " + e.description).join("\n") ||
    "- (none)";
  const scenes = p.scenes
    .map(
      (s, i) =>
        `Scene ${i + 1} (${s.type}, ${s.length_s} s) at ${s.environment}: ${s.turn.kind}: ${s.turn.what_changes} ${s.story}`
    )
    .join("\n");
  const voices = p.voices.map((v) => "- " + v.name + ": " + v.voice).join("\n");
  return `PLAN\nTitle: ${p.title}\nLogline: ${p.logline}\nPreviously: ${p.previously}\n\nEnvironments:\n${list(p.environments)}\n\nCharacters:\n${list(p.characters)}\n\nCrowds:\n${list(p.crowds)}\n\nAssets:\n${list(p.assets)}\n\nVoices:\n${voices}\n\nScenes:\n${scenes}`;
}
export function renderScript(p: Plan, written: Scene[]) {
  const voices = new Map(p.voices.map((v) => [v.name.toLowerCase(), v.voice]));
  let seconds = 0,
    count = 0;
  const scenes = p.scenes.map((s, i) => {
    let start = 0;
    const lines = prepare(written[i].shots).map((shot, n) => {
      const line = renderShot(shot, n, start, voices);
      start += shot.length_s;
      count++;
      return line;
    });
    seconds += start;
    return `${s.int_ext}. ${s.environment} — ${s.time_of_day.toUpperCase()}\n\n${written[i].paragraph.trim()}\n\n${lines.join("\n")}`;
  });
  const section = (name: string, items: Plan["characters"]) =>
    name +
    ":\n" +
    items.map((e) => "- " + e.name + ": " + compact(e.description)).join("\n");
  return (
    [
      p.title.trim() || "Untitled",
      `Specs: ${fmt(seconds)} s, ${count} shots`,
      "Logline: " + p.logline.trim(),
      "Previously: " + p.previously.trim(),
      section("Environments", p.environments),
      section("Characters", p.characters),
      ...(p.crowds.length ? [section("Crowds", p.crowds)] : []),
      ...(p.assets.length ? [section("Assets", p.assets)] : []),
      "Style:\n" + p.style.trim(),
      ...scenes
    ].join("\n\n") + "\n"
  );
}
