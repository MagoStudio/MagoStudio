import {
  APPEARANCE_MARKER,
  BODY_PLAN_QUESTION,
  BODY_PLAN_SCHEMA,
  FEATURE_LINE,
  BOARD,
  BODY_CELL,
  BODY_SUFFIX,
  CLOSE_UP_ROW_SHARE,
  DETAIL,
  FACE_CELLS,
  FACE_FRONT,
  FACE_SIDE,
  FOUR_VIEW_MIN_BODY_CELL_RATIO,
  ORDINALS,
  PLURAL_ONLY,
  STOP_WORDS,
  UNKNOWN_FRAME_CELLS,
  POSE,
  ROW_SPACING,
  VIEW_BACK,
  VIEW_DIAGONAL,
  VIEW_FRONT,
  VIEW_SIDE
} from "./characterSheetLayout.generated";

export type BodyPlan = "upright" | "four_legged";
export const resolveBodyPlan = (value: unknown): BodyPlan | null =>
  value === "upright" || value === "four_legged" ? value : null;

/** Unwrap recorded prompts and remove legacy layout text. */
export const appearanceOnly = (prompt: string): string =>
  (prompt || "")
    .split(APPEARANCE_MARKER)
    .at(-1)!
    .replace(/\b(?:character|reference|model|design)\s+sheets?\b/gi, "")
    .replace(
      /\b(?:full[- ]body\s+)?(?:character\s+)?turnarounds?(?:\s*\/\s*reference\s+sheet)?\b/gi,
      ""
    )
    .replace(
      /\bmultiple\s+(?:consistent\s+)?(?:views|angles)(?:\s*\([^)]*\))?/gi,
      ""
    )
    .replace(/^[\s,;:.-]*(?:of\s+)?/i, "")
    .replace(/\s*,\s*(?:,\s*)+/g, ", ")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

/* oxlint-disable eslint/no-magic-numbers -- Word suffix lengths in the production inflection rules. */
const wordForms = (word: string): Set<string> => {
  const forms = new Set([word]);
  if (
    word.length <= 3 ||
    !word.endsWith("s") ||
    word.endsWith("ss") ||
    PLURAL_ONLY.includes(word)
  )
    return forms;
  forms.add(word.slice(0, -1));
  if (/(?:s|x|z|ch|sh)es$/.test(word)) forms.add(word.slice(0, -2));
  if (word.endsWith("ies")) forms.add(word.slice(0, -3) + "y");
  if (word.endsWith("ves")) {
    forms.add(word.slice(0, -3) + "f");
    forms.add(word.slice(0, -3) + "fe");
  }
  return forms;
};

/* oxlint-enable eslint/no-magic-numbers */
const wordsOf = (text: string) =>
  (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (word) => !STOP_WORDS.includes(word)
  );

const selectDetails = (features: unknown, appearance: string): string[] => {
  const words = wordsOf(appearance);
  const seen = new Set<string>();
  return (Array.isArray(features) ? features : [features]).flatMap(
    (feature) => {
      if (typeof feature !== "string") return [];
      const phrase = wordsOf(feature);
      const last = phrase.pop();
      if (!last) return [];
      const forms = wordForms(last);
      const key = [
        ...phrase,
        [...forms].sort((a, b) => a.length - b.length || a.localeCompare(b))[0]
      ].join(" ");
      const occurs = words.some((_, index) => {
        const tail = words[index + phrase.length];
        return (
          tail &&
          phrase.every((part, offset) => part === words[index + offset]) &&
          [...wordForms(tail)].some((form) => forms.has(form))
        );
      });
      if (!occurs || seen.has(key)) return [];
      seen.add(key);
      return [feature.trim()];
    }
  );
};

const closeUpRow = (details: string[], width: number, height: number) => {
  const fit =
    height > 0
      ? Math.floor(width / (height * CLOSE_UP_ROW_SHARE))
      : UNKNOWN_FRAME_CELLS;
  const cellCount = Math.max(FACE_CELLS, Math.min(ORDINALS.length, fit));
  const cells = [
    FACE_FRONT,
    FACE_SIDE,
    ...details.map((detail) => DETAIL + detail)
  ].slice(0, cellCount);
  const items = cells
    .map((cell, index) => "the " + ORDINALS[index] + " is " + cell)
    .join("; ");
  return (
    "The top third of the image is one row of " +
    cells.length +
    " equal cells side by side. From left to right: " +
    items +
    "."
  );
};

const sheetArrangement = (
  bodyPlan: BodyPlan | null,
  width: number,
  height: number
): string => {
  const narrow =
    !(height > 0) ||
    width <
      FOUR_VIEW_MIN_BODY_CELL_RATIO *
        Math.round(height * (1 - CLOSE_UP_ROW_SHARE));
  if (bodyPlan !== "upright" && narrow) {
    return `Three of the same individual are shown side by side in one row across the middle of the cell, ${ROW_SPACING}. From left to right: the first ${VIEW_FRONT}; the second ${VIEW_SIDE}; the third ${VIEW_BACK}. They are small in the cell, leaving plenty of empty backdrop above and below them.`;
  }
  return `Four of the same individual are shown side by side in one row on one continuous floor, ${ROW_SPACING}. From left to right: the first ${VIEW_FRONT}; the second ${VIEW_DIAGONAL}; the third ${VIEW_SIDE}; the fourth ${VIEW_BACK}.`;
};

export const characterSheetPrompt = (
  appearance: string,
  bodyPlan: BodyPlan | null,
  frame?: unknown[] | null,
  features?: unknown
): string => {
  const text = appearanceOnly(appearance);
  const [width, height] = (frame ?? []).map(Number);
  const layout = [
    BOARD,
    closeUpRow(selectDetails(features, text), width ?? 0, height ?? 0),
    BODY_CELL + sheetArrangement(bodyPlan, width ?? 0, height ?? 0),
    POSE[0]!.toUpperCase() + POSE.slice(1) + BODY_SUFFIX
  ].join(" ");
  return [layout, FEATURE_LINE, APPEARANCE_MARKER + text].join("\n\n");
};
export const sheetOutputSize = (kind: unknown, size: unknown[]): unknown[] =>
  (kind === "character" || kind === "crowd") &&
  size.length === 2 &&
  Number(size[0]) > 0 &&
  Number(size[0]) < Number(size[1])
    ? [size[1], size[0]]
    : [...size];

/** Automatic classification stays outside the fingerprint and never blocks a render. */
export const classifyBodyPlan = async (
  appearance: string,
  call: (prompt: string) => Promise<string>
): Promise<BodyPlan | null> => {
  try {
    const answer = JSON.parse(
      await call(
        BODY_PLAN_QUESTION +
          appearance +
          "\n\nReturn JSON matching this schema: " +
          JSON.stringify(BODY_PLAN_SCHEMA)
      )
    ) as { body_plan?: unknown };
    return resolveBodyPlan(answer.body_plan);
  } catch {
    return null;
  }
};
