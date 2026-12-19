import { describe, expect, it } from "vitest";

import { buildShortStorySummaryFromArc } from "./buildShortStorySummaryFromArc";

const ARC = {
  hook: "At 0–3s, Captain Mara wakes up.",
  inciting_incident: "At 3-8s, a voice breaks off.",
  rising_action: "At 8–24 s: she finds every deck empty.",
  climax: "Her reflection waves first."
};
const SCRIPT = `The Empty Ship

Specs: 30 s, 3 shots

Logline: A captain wakes up alone on a cruise ship.

Environments:
- Grand Atrium: five decks of balconies.
- Grand Atrium (At Night): the same decks in the dark.

Characters:
- Captain Mara: a tall woman in a white uniform.

Assets:
- Coffee Cup: a tipped white cup.
`;

describe("buildShortStorySummaryFromArc", () => {
  it("takes the story line, characters and places from the script, and the beats from the arc without timings", () => {
    expect(
      buildShortStorySummaryFromArc({
        arc: ARC,
        scriptWrittenFromArc: SCRIPT,
        lengthS: 30
      })
    ).toEqual({
      logline: "A captain wakes up alone on a cruise ship.",
      characters: ["Captain Mara"],
      places: ["Grand Atrium"],
      genre: "",
      lengthS: 30,
      beats: [
        "Captain Mara wakes up.",
        "A voice breaks off.",
        "She finds every deck empty.",
        "Her reflection waves first."
      ]
    });
  });

  it("shows only the beats of an arc whose script was replaced", () => {
    expect(
      buildShortStorySummaryFromArc({
        arc: ARC,
        scriptWrittenFromArc: null,
        lengthS: 30
      })
    ).toMatchObject({
      logline: "",
      characters: [],
      places: [],
      lengthS: null
    });
  });
});
