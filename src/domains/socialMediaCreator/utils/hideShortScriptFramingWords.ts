const SIDE_AFTER_DIRECTION_PATTERN =
  /\b(to|toward|towards|from|at|on|into|onto)\s+(?:the\s+)?frame-(left|right)\b/gi;

export const hideShortScriptFramingWords = (action: string): string =>
  action
    .replace(SIDE_AFTER_DIRECTION_PATTERN, "$1 the $2")
    .replace(/\b(?:In depth )?in the middle of the frame,?\s*/gi, "")
    .replace(/\s*(?:centred )?frame-(?:left|right)(?: edge)?/gi, "")
    .replace(/\bcentred,?\s*/gi, "")
    .replace(/\s*in the foreground/gi, "")
    .replace(/\s+,/g, ",")
    .replace(/,\s*,/g, ",")
    .replace(/^\s*,\s*/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
