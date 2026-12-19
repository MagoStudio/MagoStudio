import { describe, expect, it } from "vitest";

import { splitShortScriptTags } from "./splitShortScriptTags";

describe("splitShortScriptTags", () => {
  it("turns each @Name of the cast into a tag, longest names first", () => {
    expect(
      splitShortScriptTags(
        "@Krampus sets down @Lump of Coal by @Krampus Workshop's door.",
        ["Krampus", "Krampus Workshop", "Lump of Coal"]
      )
    ).toEqual([
      { kind: "tag", name: "Krampus" },
      { kind: "text", text: " sets down " },
      { kind: "tag", name: "Lump of Coal" },
      { kind: "text", text: " by " },
      { kind: "tag", name: "Krampus Workshop" },
      { kind: "text", text: "'s door." }
    ]);
  });

  it("leaves an @ that names no cast member as text", () => {
    expect(splitShortScriptTags("Mail me @home, @Cat.", ["Cat"])).toEqual([
      { kind: "text", text: "Mail me @home, " },
      { kind: "tag", name: "Cat" },
      { kind: "text", text: "." }
    ]);
  });
});
