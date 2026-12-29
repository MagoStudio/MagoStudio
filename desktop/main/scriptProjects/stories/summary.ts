/* oxlint-disable eslint/no-magic-numbers -- summary length in short_story */
import { textOf } from "../../vlm/dialogue";
import { normalizeSheetToken } from "../casting/untaggedSpeakers";
import { MAX_SHEET_REFERENCES } from "../sheets/planSheetRun";

import { prompts, rules } from "./contracts.generated";
import {
  ask,
  frame,
  optional,
  type Answer,
  type Complete,
  type Row
} from "./model";

export type Summary = Omit<Answer<"story">, "images" | "user_set_length"> & {
  user_set_length?: boolean;
};
export async function summary(
  run: Complete,
  idea: string,
  images: Row[],
  settings: Row = {},
  previous?: Summary,
  change?: string
) {
  const parts = [frame(prompts.story, settings), "IDEA:\n" + idea.trim()];
  if (images.length)
    parts.push(
      "IMAGES:\n" +
        images
          .map(
            (i) =>
              `- asset_id ${textOf(i.asset_id)}: ${textOf(i.caption) || "(no description)"}`
          )
          .join("\n")
    );
  if (previous) {
    const { title, logline, characters, places, genre, length_s, beats } =
      previous;
    parts.push(
      "EARLIER STORY:\n" +
        JSON.stringify({
          title,
          logline,
          characters,
          places,
          genre,
          length_s,
          beats
        })
    );
  }
  if (change) parts.push("CHANGE:\n" + change.trim());
  const { images: jobs, ...story } = await ask(run, "story", ...parts);
  story.beats = story.beats
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);
  const proposals = new Map(jobs.map((j) => [j.asset_id, j]));
  for (const image of images) {
    if (image.by_user) continue;
    const proposed = proposals.get(String(image.asset_id));
    image.job = proposed?.job ?? "idea_only";
    image.subject =
      proposed && (proposed.job === "use_as_is" || proposed.job === "draw_from")
        ? proposed.subject.trim()
        : "";
  }
  return story;
}
export function storySource(idea: string, images: Row[], s?: Summary) {
  if (!s) return idea.trim();
  return [
    idea.trim(),
    "",
    "APPROVED STORY (the user agreed to it; follow it: these characters with these names, these places, these events in this order, this ending, this genre and length):",
    "Title: " + s.title,
    "Story: " + s.logline,
    "Characters: " + s.characters.join("; "),
    "Places: " + s.places.join("; "),
    "Genre: " + s.genre,
    `Length: ${s.length_s} seconds${s.user_set_length ? " (asked for by the user)" : ""}`,
    "Events, in order:",
    ...s.beats.map((b) => "- " + b),
    ...(images.some((i) => i.job === "style")
      ? [
          "The user's style images set the look only (palette, medium, texture, light), never the setting or the subjects."
        ]
      : [])
  ].join("\n");
}

const normalized = (value: unknown) => {
  const raw = textOf(value);
  const parts = raw.split("--").map(normalizeSheetToken);
  return parts.every(Boolean)
    ? parts.join("--").slice(0, 200)
    : normalizeSheetToken(raw);
};
const castLine = (member: Row) =>
  `- ${textOf(member.token)} (${textOf(member.kind)}): ${textOf(member.name)}, ${textOf(member.prompt) || textOf(member.description)}`;
const captionLine = (image: Row) =>
  `- ${textOf(image.asset_id)}: ${textOf(image.caption) || "(no description)"}`;
export async function matchImages(run: Complete, images: Row[], keys: Row[]) {
  const cast = keys.filter(
    (k) => k.enabled !== false && k.role !== "storyboard"
  );
  const assignments = new Map<Row, Row>();
  const taken = new Set(images.filter((i) => i.applied).map((i) => i.token));
  const unmatched: Row[] = [];
  for (const image of images) {
    if (image.applied || image.job === "idea_only" || image.job === "style")
      continue;
    if (image.by_user && image.token && image.token === image.subject) {
      const target = cast.find((k) => k.token === image.token);
      if (target) {
        assignments.set(image, target);
        taken.add(target.token);
      }
      continue;
    }
    const subject = normalized(textOf(image.subject).split(",")[0]);
    const key =
      subject &&
      cast.find((k) =>
        [k.name, k.token].some((n) => normalized(n) === subject)
      );
    if (key && !taken.has(key.token)) {
      assignments.set(image, key);
      taken.add(key.token);
    } else unmatched.push(image);
  }
  if (cast.length && unmatched.length) {
    const listing = cast.map(castLine).join("\n");
    const captions = unmatched.map(captionLine).join("\n");
    const result = await optional(
      ask(
        run,
        "match",
        rules.match,
        "CAST:\n" + listing,
        "IMAGES:\n" + captions
      )
    );
    for (const match of result?.matches ?? []) {
      const image = unmatched.find((i) => i.asset_id === match.asset_id);
      const key = cast.find((k) => k.token === match.token);
      if (!image || !key || assignments.has(image) || taken.has(key.token))
        continue;
      image.job ??= match.use_as_is ? "use_as_is" : "draw_from";
      assignments.set(image, key);
      taken.add(key.token);
    }
  }
  return assignments;
}

export async function pickStyleImages(
  run: Complete,
  cast: Row[],
  styleImages: Row[]
) {
  const styleImageIds = styleImages.map((image) => textOf(image.asset_id));
  const picks = new Map(
    cast.map((member) => [
      textOf(member.token),
      styleImageIds.slice(0, MAX_SHEET_REFERENCES)
    ])
  );
  if (!cast.length || styleImageIds.length <= MAX_SHEET_REFERENCES)
    return picks;
  const answer = await optional(
    ask(
      run,
      "stylePick",
      rules.stylePick.replaceAll("{limit}", String(MAX_SHEET_REFERENCES)),
      "CAST:\n" + cast.map(castLine).join("\n"),
      "STYLE IMAGES:\n" + styleImages.map(captionLine).join("\n")
    )
  );
  for (const pick of answer?.picks ?? []) {
    const chosenIds = [...new Set(pick.asset_ids)]
      .filter((id) => styleImageIds.includes(id))
      .slice(0, MAX_SHEET_REFERENCES);
    if (picks.has(pick.token) && chosenIds.length)
      picks.set(pick.token, chosenIds);
  }
  return picks;
}
