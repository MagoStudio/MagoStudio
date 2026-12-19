/* oxlint-disable eslint/no-magic-numbers -- frame dimensions and production limits */
import { localStoryPrompts } from "../../../shared/storyPrompts.generated";
import { buildStructuredPrompt } from "../casting/qwenStructuredCall";
import { stripQwenReasoning } from "../stripQwenReasoning";

import { rules, schemas } from "./contracts.generated";

export type Row = Record<string, unknown>;
export type Complete = (prompt: string) => Promise<string>;
type Schema = {
  type: string;
  nullable?: boolean;
  enum?: readonly string[];
  properties?: Record<string, Schema>;
  required?: readonly string[];
  items?: Schema;
};
export type Value<S> =
  | (S extends { nullable: true } ? null : never)
  | (S extends { enum: readonly (infer E)[] }
      ? E
      : S extends {
            type: "object";
            properties: infer P;
          }
        ? S extends { required: readonly (infer R)[] }
          ? { [K in keyof P & R]: Value<P[K]> } & {
              [K in Exclude<keyof P, R>]?: Value<P[K]>;
            }
          : { [K in keyof P]?: Value<P[K]> }
        : S extends { items: infer I }
          ? Value<I>[]
          : S extends { type: "boolean" }
            ? boolean
            : S extends { type: "string" }
              ? string
              : number);
export type Answer<K extends keyof typeof schemas> = Value<(typeof schemas)[K]>;
export type Plan = Answer<"outline">;
export type Scene = Answer<"scene">;

// The local API accepts a single string. Validate that response against the
// very same contract embedded in the prompt, including nested enums and nulls.
export function validate(schema: Schema, v: unknown, path: string): void {
  if (schema.nullable && v === null) return;
  if (
    schema.type === "object" &&
    v &&
    typeof v === "object" &&
    !Array.isArray(v)
  ) {
    for (const [key, child] of Object.entries(schema.properties ?? {})) {
      if (Object.hasOwn(v, key) || schema.required?.includes(key))
        validate(child, (v as Row)[key], path + "." + key);
    }
    return;
  }
  if (schema.type === "array" && Array.isArray(v) && schema.items) {
    v.forEach((item, i) => validate(schema.items!, item, `${path}[${i}]`));
    return;
  }
  if (
    schema.type === "integer"
      ? Number.isInteger(v)
      : schema.type === "number"
        ? Number.isFinite(v)
        : schema.type === "string"
          ? typeof v === "string" && (!schema.enum || schema.enum.includes(v))
          : schema.type === "boolean" && typeof v === "boolean"
  )
    return;
  throw Error(path + " must be " + (schema.enum?.join(" or ") ?? schema.type));
}
export class InvalidResponse extends Error {}
export async function structured<T>(
  run: Complete,
  parts: string[],
  schema: Row,
  parse: (data: unknown) => T
): Promise<T> {
  const prompt = buildStructuredPrompt(parts, schema);
  let retry = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const answer = await run(prompt + retry);
    try {
      return parse(JSON.parse(stripQwenReasoning(answer)));
    } catch (e) {
      retry =
        "\n\nRETRY REQUIREMENT: The previous answer was rejected: " +
        String(e).slice(0, 600) +
        ". Return the complete corrected JSON object immediately.";
    }
  }
  throw new InvalidResponse("The Story model returned invalid JSON. " + retry);
}
export function ask<K extends keyof typeof schemas>(
  run: Complete,
  key: K,
  ...parts: string[]
) {
  const schema = schemas[key];
  return structured(run, parts, schema, (data) => {
    validate(schema, data, key);
    return data as Answer<K>;
  });
}
export async function optional<T>(result: Promise<T>) {
  try {
    return await result;
  } catch (e) {
    if (e instanceof InvalidResponse) return undefined;
    throw e;
  }
}

export function storyAspect(settings: Row) {
  const aspect = settings.render_aspect;
  return typeof aspect === "string" &&
    ["4:3", "3:4", "1:1", "16:9", "9:16"].includes(aspect)
    ? aspect
    : "9:16";
}
export const verticalStory = (settings: Row) =>
  storyAspect(settings) === "9:16" || settings.crop_aspect === "9:16";

export function keptPercent(settings: Row) {
  const aspect = storyAspect(settings);
  if (settings.crop_aspect !== "9:16" || aspect === "9:16") return undefined;
  const [w, h] = aspect.split(":").map(Number);
  return w > 0 && h > 0 ? Math.round((100 * 9 * h) / (16 * w)) : undefined;
}
export function frame(text: string, settings: Row, custom = false) {
  const percent = keptPercent(settings);
  let composition: Record<string, string> = percent ? rules.crop : rules.native;
  if (!verticalStory(settings)) {
    const aspect = storyAspect(settings);
    // The production templates also name the format outside their placeholders.
    if (!custom)
      text = text
        .replaceAll("9:16 or vertical framing", "the output aspect ratio")
        .replace(
          /vertical (social )?video(s?)(?: \(9:16\))?/g,
          aspect + " $1video$2"
        );
    composition = {
      NO_WIDE_SHOT: "the subject must remain readable",
      MIDDLE: "in the frame",
      SCRIPT_COMPOSITION:
        "Compose for the full " + aspect + " frame without cropping.",
      SCENE_COMPOSITION: "composition for the full " + aspect + " frame:",
      CONTINUITY_COMPOSITION:
        "a composition that does not fit the " + aspect + " frame"
    };
  }
  for (const [key, value] of Object.entries(composition)) {
    text = text.replaceAll(
      "{{" + key + "}}",
      value
        .replaceAll("{render_aspect}", String(settings.render_aspect))
        .replaceAll("{kept_percent}", String(percent))
    );
  }
  return text;
}

// Projects created by the original local writer saved the defaults as overrides.
const legacy = {
  chat: "Help the filmmaker refine the idea. Keep the requested details and answer in the filmmaker's language. {story_rules}\n{state}",
  story:
    "Write a short visual story with a clear hook, rising action and a satisfying ending. Keep the cast and locations consistent.",
  casting:
    "Preserve recurring character identities and visual details. Use clear actions and compositions that read on a phone."
};
export function overrides(
  values: Partial<Record<keyof typeof legacy, string>>
) {
  const result = { ...values };
  for (const key of Object.keys(legacy) as (keyof typeof legacy)[]) {
    const value = result[key]?.replace(/\r\n/g, "\n").trim();
    if (
      !value ||
      value === legacy[key] ||
      value === localStoryPrompts[key].trim()
    )
      delete result[key];
  }
  return result;
}
