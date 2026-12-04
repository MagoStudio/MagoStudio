export const getImageTagSlots = (prompt: string): Set<string> =>
  new Set(Array.from(prompt.matchAll(/@image(\d+)\b/gi), (match) => match[1]));
