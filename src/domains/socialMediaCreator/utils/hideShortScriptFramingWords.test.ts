import { describe, expect, it } from "vitest";

import { hideShortScriptFramingWords } from "./hideShortScriptFramingWords";

describe("hideShortScriptFramingWords", () => {
  it("drops where in the frame things stand, keeping what happens", () => {
    expect(
      hideShortScriptFramingWords(
        "In depth in the middle of the frame, @Krampus in the foreground frame-left reaches down, while @Cat deliberately shoves the coal."
      )
    ).toBe("@Krampus reaches down, while @Cat deliberately shoves the coal.");
    expect(
      hideShortScriptFramingWords(
        "@Cat, centred frame-right on the table, bats the coal."
      )
    ).toBe("@Cat, on the table, bats the coal.");
  });
});

describe("hideShortScriptFramingWords after a direction", () => {
  it("keeps where someone goes or looks as plain words", () => {
    expect(hideShortScriptFramingWords("@Cat runs to frame-left.")).toBe(
      "@Cat runs to the left."
    );
    expect(
      hideShortScriptFramingWords(
        "@Krampus turns toward frame-right and growls."
      )
    ).toBe("@Krampus turns toward the right and growls.");
  });
});
