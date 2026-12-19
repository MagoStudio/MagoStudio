import { ShortScriptCastMember } from "./parseShortScript";

const CHARACTER_COLOR_CLASS_NAMES = [
  "text-code-100",
  "text-code-200",
  "text-code-300",
  "text-code-400"
];
const PLACE_COLOR_CLASS_NAME = "text-glyph-secondary";
const OBJECT_COLOR_CLASS_NAME = "text-glyph-tertiary";

export const buildShortScriptTagColorClassNames = (
  cast: ShortScriptCastMember[]
) => {
  const colorClassNameByName = new Map<string, string>();
  let characterIndex = 0;
  for (const castMember of cast) {
    if (castMember.kind === "character" || castMember.kind === "crowd") {
      colorClassNameByName.set(
        castMember.name,
        CHARACTER_COLOR_CLASS_NAMES[
          characterIndex % CHARACTER_COLOR_CLASS_NAMES.length
        ]
      );
      characterIndex += 1;
    } else
      colorClassNameByName.set(
        castMember.name,
        castMember.kind === "place"
          ? PLACE_COLOR_CLASS_NAME
          : OBJECT_COLOR_CLASS_NAME
      );
  }
  return colorClassNameByName;
};
