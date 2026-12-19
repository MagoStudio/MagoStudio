const SCENE_HEADING_PATTERN =
  /^(?:INT\.\/EXT\.|EXT\.\/INT\.|INT\/EXT\.|EXT\/INT\.|I\/E\.|INT\.|EXT\.)\s+.+\s+[—–-]\s+.+?\s*$/im;
const SPOKEN_LINE_PATTERN =
  /^\s*[A-Z][A-Z0-9 .'-]*(?:\s*\([^)\n]*\))?\s*:\s*["“].+?["”]\s*$/gm;

export const isShortScriptSource = (text: string) =>
  SCENE_HEADING_PATTERN.test(text) ||
  (text.match(SPOKEN_LINE_PATTERN)?.length ?? 0) >= 2;
