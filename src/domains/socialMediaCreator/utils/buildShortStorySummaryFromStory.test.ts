import { describe, expect, it } from "vitest";

import { buildShortStorySummaryFromStory } from "./buildShortStorySummaryFromStory";

describe("buildShortStorySummaryFromStory", () => {
  it("keeps the story and shortens each character to its name", () => {
    expect(
      buildShortStorySummaryFromStory({
        title: "The Empty Ship",
        logline: "A captain wakes up alone.",
        characters: ["Mara, a tall captain", "Finn"],
        places: ["Grand Atrium"],
        genre: "Mystery",
        length_s: 30,
        beats: ["Mara wakes up."]
      })
    ).toEqual({
      logline: "A captain wakes up alone.",
      characters: ["Mara", "Finn"],
      places: ["Grand Atrium"],
      genre: "Mystery",
      lengthS: 30,
      beats: ["Mara wakes up."]
    });
  });
});
