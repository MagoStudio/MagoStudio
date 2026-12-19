import { localStoryPrompts } from "../../../shared/storyPrompts.generated";
/* oxlint-disable eslint/no-magic-numbers -- short_script and short_lean timing and repair policy */
import { textOf } from "../../vlm/dialogue";

import { leanCast, sheetPrompts } from "./cast";
import { prompts, rules } from "./contracts.generated";
import {
  ask,
  frame,
  verticalStory,
  optional,
  type Answer,
  type Complete,
  type Plan,
  type Row,
  type Scene
} from "./model";
import { fitPlan, fitScene, planText, renderScript } from "./screenplay";
import {
  check,
  isScript,
  limit,
  lineErrors,
  planErrors,
  sourceLines
} from "./validate";

type Input = {
  source: string;
  settings: Row;
  images: Row[];
  writer?: string;
  customCasting?: boolean;
};
type Output = {
  script: string;
  target: number;
  arc: Plan["arc"];
  beats: string[];
  warnings: string[];
  casting?: Row;
};
type Lines = ReturnType<typeof sourceLines>;
type Essentials = Answer<"essentials">;
const linesBlock = (lines: Lines) =>
  "SOURCE LINES:\n" +
  lines.map((l) => `${l.id}. ${l.speaker}: "${l.line}"`).join("\n");
function constraints(e: Essentials) {
  const parts = [
    "ESSENTIALS OF THIS SCRIPT (hard constraints: keep every exchange below, in this order, with every line marked CORE; a line may lose words but is never reworded):"
  ];
  e.exchanges.forEach(({ why, lines }, i) => {
    parts.push(
      `Exchange ${i + 1}: ${why}`,
      ...lines.map(
        (l) => `  ${l.core ? "CORE" : "may cut"} - ${l.speaker}: "${l.line}"`
      )
    );
  });
  if (e.events.length)
    parts.push("Turning points to keep: " + e.events.join("; "));
  return parts.join("\n");
}
function imagesBlock(images: Row[]) {
  const jobs = images.some((i) => i.job);
  return [
    jobs
      ? "IMAGES THE USER ATTACHED, each with what it is for:"
      : "IMAGES THE USER ATTACHED (build the characters, places and things they show on them, and let their look guide the style):",
    ...images.map((image, i) => {
      const note =
        rules.jobs[image.job as keyof typeof rules.jobs] ??
        rules.jobs.idea_only;
      return (
        `${i + 1}. ${textOf(image.caption) || "(no description)"}` +
        (jobs
          ? " (" +
            note.replaceAll(
              "{subject}",
              () => textOf(image.subject) || "its subject"
            ) +
            ")"
          : "")
      );
    })
  ].join("\n");
}
function duration({
  target_duration_s: n,
  user_set_length: asked
}: Pick<Plan, "target_duration_s" | "user_set_length">) {
  const max = 6 * limit;
  return {
    target: asked && n > 0 ? Math.min(n, max) : n >= 60 && n <= 70 ? n : 65,
    warnings:
      asked && n > max
        ? [
            `A short is at most ${max} s; this one was cut to that length from the ${n} s asked for.`
          ]
        : []
  };
}
const bullets = (errors: string[]) => errors.map((e) => "- " + e).join("\n");
const blocking = (errors: string[]) =>
  errors.filter((e) => rules.blocking.some((m) => e.includes(m)));
function sceneParts(
  p: Plan,
  i: number,
  lines: Lines,
  settings: Row,
  previous?: Scene,
  errors?: string[]
) {
  const s = p.scenes[i];
  const before = p.scenes[i - 1]?.end_state ?? "(this is the first scene)";
  const after =
    p.scenes[i + 1]?.start_state ??
    "(this is the last scene: it ends on the climax)";
  const selected = lines.filter((l) => s.line_ids.includes(l.id));
  const parts = [
    frame(prompts.scene_writer, settings),
    planText(p),
    `THIS SCENE: scene ${i + 1} of ${p.scenes.length}
Environment: ${s.environment} (${s.int_ext}, ${s.time_of_day})
Type: ${s.type}
Length: ${s.length_s} s
Turn (${s.turn.kind}): ${s.turn.what_changes}
Story: ${s.story}
Start state: ${s.start_state}
Camera side: ${s.camera_side}
End state: ${s.end_state}
End of the scene before: ${before}
Start of the scene after: ${after}`
  ];
  if (selected.length) parts.push(linesBlock(selected));
  if (errors)
    parts.push(
      "YOUR PREVIOUS SHOTS:\n" +
        JSON.stringify(previous) +
        "\nA checker found these problems. Fix every one, change nothing else:\n" +
        bullets(errors)
    );
  return parts;
}
async function lean(
  run: Complete,
  input: Input,
  extra: string[],
  essentials?: Essentials
): Promise<Output | undefined> {
  const { source, settings } = input;
  const lines = essentials ? sourceLines(source) : [];
  const parts = [
    frame(prompts.outline, settings),
    "SOURCE:\n" + source,
    ...(lines.length ? [linesBlock(lines)] : []),
    extra.join("\n\n")
  ];
  const first = await optional(ask(run, "outline", ...parts));
  if (!first?.scenes.length) return;
  const { target, warnings } = duration(first);
  let plan = fitPlan(first, target),
    issues = planErrors(plan, target, lines, essentials);
  for (let i = 0; i < 2 && blocking(issues).length; i++) {
    const repair = await optional(
      ask(
        run,
        "outline",
        ...parts,
        "YOUR PREVIOUS PLAN:\n" +
          JSON.stringify(plan) +
          "\nA checker found these problems. Fix every one and change nothing else; return the whole plan:\n" +
          bullets(blocking(issues))
      )
    );
    if (!repair?.scenes.length) break;
    const candidate = fitPlan(repair, target);
    const next = planErrors(candidate, target, lines, essentials);
    if (blocking(next).length > blocking(issues).length) break;
    plan = candidate;
    issues = next;
  }
  // The desktop text runner owns one model slot per project. Keep the same
  // independent requests, but never start two cloud turns or GPU loads at once.
  if (plan.scenes.length > 6) return;
  let written: Scene[] = [];
  for (const [i, s] of plan.scenes.entries()) {
    const scene = await optional(
      ask(run, "scene", ...sceneParts(plan, i, lines, settings))
    );
    if (!scene?.shots.length) return;
    written.push(fitScene(s, scene));
  }
  const assess = (scenes: Scene[]) => {
    const script = renderScript(plan, scenes);
    return {
      script,
      errors: [
        ...check(
          script,
          target,
          plan.arc,
          source,
          essentials,
          verticalStory(settings)
        ),
        ...lineErrors(plan, scenes)
      ]
    };
  };
  let best = assess(written);
  for (let round = 0; round < 2; round++) {
    const next = [...written];
    for (const [i, s] of plan.scenes.entries()) {
      const errors = best.errors.filter(
        (e) =>
          Number(e.match(/^Scene (\d+)\b/)?.[1]) === i + 1 &&
          (!round || rules.second.some((m) => e.includes(m)))
      );
      if (!errors.length) continue;
      const repaired = await optional(
        ask(
          run,
          "scene",
          ...sceneParts(plan, i, lines, settings, written[i], errors)
        )
      );
      if (repaired?.shots.length) next[i] = fitScene(s, repaired);
    }
    if (next.every((s, i) => s === written[i])) break;
    const candidate = assess(next);
    if (candidate.errors.length > best.errors.length) break;
    written = next;
    best = candidate;
  }
  const casting = input.customCasting
    ? undefined
    : leanCast(
        best.script,
        plan,
        await sheetPrompts(plan, run),
        verticalStory(settings)
      );
  return {
    script: best.script,
    target,
    arc: plan.arc,
    beats: plan.beats,
    casting,
    warnings: [
      ...warnings,
      ...best.errors,
      ...issues.filter((e) => !best.errors.includes(e)).map((e) => "Plan: " + e)
    ]
  };
}

export function applyContinuity(
  script: string,
  fixes: Answer<"continuity">["fixes"]
) {
  const lines = script.split("\n");
  let scene = 0,
    opening = false;
  const slug = /^(?:INT|EXT|I\/E|INT\.?\/EXT|EXT\.?\/INT)\.\s+.+\s+[—–-]\s+.+/i;
  const shot = /^\s*\[Shot\s+(\d+)\]\s*\(([^)]*)\)/i;
  return lines
    .map((line) => {
      if (slug.test(line.trim())) {
        scene++;
        opening = true;
        return line;
      }
      if (!scene || !line.trim()) return line;
      const m = line.match(shot);
      if (!m && !opening) return line;
      opening = false;
      const fix = fixes
        .find((f) => f.scene === scene && f.shot === Number(m?.[1] ?? 0))
        ?.text.trim()
        .replace(/\s+/g, " ");
      if (!fix || slug.test(fix)) return line;
      const replacement = fix.match(shot);
      if (
        m?.[1] !== replacement?.[1] ||
        m?.[2].replace(/\s/g, "") !== replacement?.[2].replace(/\s/g, "")
      )
        return line;
      return fix;
    })
    .join("\n");
}
export async function writeScript(
  run: Complete,
  input: Input
): Promise<Output> {
  const { source, settings, images, writer } = input;
  const essentials =
    isScript(source) && !source.includes("CHANGE REQUESTED BY THE USER:")
      ? await optional(
          ask(
            run,
            "essentials",
            frame(prompts.essentials, settings),
            "SCRIPT:\n" + source
          )
        )
      : undefined;
  const extra = [
    ...(essentials ? [constraints(essentials)] : []),
    ...(images.length ? [imagesBlock(images)] : [])
  ];
  if (!writer) {
    const result = await lean(run, input, [...extra, rules.limits], essentials);
    if (result) return result;
  }
  const parts = [
    frame(writer || localStoryPrompts.story, settings, !!writer),
    "SOURCE:\n" + source
  ];
  const clean = (s: string) =>
    s
      .trim()
      .replace(/^\x60{3}[a-z]*\s*\n|\n?\s*\x60{3}$/g, "")
      .trim();
  let parsed = await ask(run, "script", ...parts, ...extra, rules.limits);
  const { target, warnings } = duration(parsed);
  let script = clean(parsed.script);
  const assess = (s: string, arc: Plan["arc"]) =>
    check(s, target, arc, source, essentials, verticalStory(settings));
  let errors = assess(script, parsed.arc);
  for (let round = 0; round < 2 && errors.length; round++) {
    const limits = rules.limits.replace(
      /a video needs at least.*? seconds\./,
      `a ${target} second video has at least ${Math.ceil(target / limit)} scenes.`
    );
    const repair = await optional(
      ask(
        run,
        "script",
        ...parts,
        limits,
        "YOUR PREVIOUS SCRIPT:\n" + script,
        `Target length: ${target} s. A checker found these problems. Fix every one and change nothing else; return the whole corrected script with the same target_duration_s and user_set_length:\n${bullets(errors)}`,
        ...extra
      )
    );
    if (!repair?.script.trim()) break;
    const next = assess(clean(repair.script), repair.arc);
    if (next.length > errors.length) break;
    parsed = repair;
    script = clean(parsed.script);
    errors = next;
  }
  if (!script) throw Error("The Story model returned an empty screenplay.");
  const report = await optional(
    ask(
      run,
      "continuity",
      frame(prompts.continuity, settings),
      "SCRIPT:\n" + script
    )
  );
  if (report?.fixes.length) {
    const fixed = applyContinuity(script, report.fixes);
    const next = assess(fixed, parsed.arc);
    if (next.length <= errors.length) {
      script = fixed;
      errors = next;
    }
  }
  return {
    script,
    target,
    arc: parsed.arc,
    beats: parsed.beats,
    warnings: [...warnings, ...errors]
  };
}
