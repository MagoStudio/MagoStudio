import { describe, expect, it } from "vitest";

import { buildCutWithSoundtrackFileName } from "./buildCutWithSoundtrackFileName";

describe("buildCutWithSoundtrackFileName", () => {
  it("tells the mixed film apart from the plain export", () => {
    expect(buildCutWithSoundtrackFileName("The Duel")).toBe(
      "The Duel - with soundtrack.mp4"
    );
  });

  it("falls back to cut for an unnamed project", () => {
    expect(buildCutWithSoundtrackFileName(null)).toBe(
      "cut - with soundtrack.mp4"
    );
  });

  it("keeps the name inside the download folder", () => {
    expect(buildCutWithSoundtrackFileName("../x")).toBe(
      "_x - with soundtrack.mp4"
    );
  });
});
