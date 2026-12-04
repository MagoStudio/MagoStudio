import { describe, expect, it } from "vitest";

import { splitTextForMiddleTruncation } from "./splitTextForMiddleTruncation";

describe("splitTextForMiddleTruncation", () => {
  it("keeps the end of the text whole so only the start can be cut", () => {
    expect(splitTextForMiddleTruncation("dark_cedar_forest_v6", 6)).toEqual({
      textStart: "dark_cedar_for",
      textEnd: "est_v6"
    });
  });

  it("never cuts an emoji in half at the split", () => {
    expect(splitTextForMiddleTruncation("castle_🏰_night", 7)).toEqual({
      textStart: "castle_",
      textEnd: "🏰_night"
    });
  });

  it("keeps a text shorter than the kept end whole", () => {
    expect(splitTextForMiddleTruncation("v1", 6)).toEqual({
      textStart: "",
      textEnd: "v1"
    });
  });
});
