export const getAudioTagSlots = (prompt: string): Set<string> =>
  new Set(Array.from(prompt.matchAll(/@audio(\d+)\b/gi), (match) => match[1]));
