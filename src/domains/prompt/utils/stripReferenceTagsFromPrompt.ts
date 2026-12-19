const REFERENCE_TAG = /(?<!\w)@(?:image|video|audio)\d+\b(?:['’]s\b)?,?/gi;
const EMPTY_BRACKETS = /\(\s*\)|\[\s*\]/g;
const REPEATED_BLANKS = /[ \t]{2,}/g;
const LINE_EDGE_BLANKS = /^[ \t]+|[ \t]+$/gm;

export const stripReferenceTagsFromPrompt = (prompt: string): string =>
  prompt
    .replace(REFERENCE_TAG, "")
    .replace(EMPTY_BRACKETS, "")
    .replace(REPEATED_BLANKS, " ")
    .replace(LINE_EDGE_BLANKS, "")
    .trim();
