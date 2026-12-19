export type ShortScriptTextPart =
  | { kind: "text"; text: string }
  | { kind: "tag"; name: string };

export const splitShortScriptTags = (
  text: string,
  castNames: string[]
): ShortScriptTextPart[] => {
  const namesLongestFirst = [...castNames].sort((a, b) => b.length - a.length);
  const parts: ShortScriptTextPart[] = [];
  let rest = text;
  while (rest.length > 0) {
    const tagStart = rest.indexOf("@");
    const taggedName =
      tagStart < 0
        ? undefined
        : namesLongestFirst.find((name) => rest.startsWith(name, tagStart + 1));
    if (tagStart < 0 || taggedName === undefined) {
      const textEnd = tagStart < 0 ? rest.length : tagStart + 1;
      const previous = parts.at(-1);
      if (previous?.kind === "text") previous.text += rest.slice(0, textEnd);
      else parts.push({ kind: "text", text: rest.slice(0, textEnd) });
      rest = rest.slice(textEnd);
      continue;
    }
    if (tagStart > 0) {
      const previous = parts.at(-1);
      if (previous?.kind === "text") previous.text += rest.slice(0, tagStart);
      else parts.push({ kind: "text", text: rest.slice(0, tagStart) });
    }
    parts.push({ kind: "tag", name: taggedName });
    rest = rest.slice(tagStart + 1 + taggedName.length);
  }
  return parts;
};
