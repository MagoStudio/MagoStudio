import { Short } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { listShortStories } from "./listShortStories";

const story = {
  title: "Christmas Cat Chaos",
  logline: "Two cats wreck Christmas dinner.",
  characters: ["Pepper, a black cat"],
  places: ["Kitchen"],
  genre: "Comedy",
  length_s: 15,
  beats: ["Pepper eyes the turkey."]
};

describe("listShortStories", () => {
  it("lists every version of the story in order", () => {
    const stories = [
      { story, message_id: null, created_at: null },
      {
        story: { ...story, title: "Dog Days" },
        message_id: "m2",
        created_at: null
      }
    ];
    expect(listShortStories({ stories } as unknown as Short)).toEqual(stories);
  });

  it("lists nothing for a short with no story or before it loads", () => {
    expect(listShortStories({} as Short)).toEqual([]);
    expect(listShortStories(undefined)).toEqual([]);
  });
});
