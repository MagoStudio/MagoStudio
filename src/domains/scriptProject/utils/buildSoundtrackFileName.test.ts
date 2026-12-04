import { describe, expect, it } from "vitest";

import { buildSoundtrackFileName } from "./buildSoundtrackFileName";

describe("buildSoundtrackFileName", () => {
  it("names the file after the project and the version", () => {
    expect(buildSoundtrackFileName("The Duel", 3)).toBe(
      "The Duel - soundtrack v3.mp3"
    );
  });

  it("replaces characters a filesystem would reject", () => {
    expect(buildSoundtrackFileName("Act 1: <draft>", 1)).toBe(
      "Act 1_ _draft_ - soundtrack v1.mp3"
    );
  });

  it("falls back to the version alone for an unnamed project", () => {
    expect(buildSoundtrackFileName(undefined, 2)).toBe("soundtrack v2.mp3");
    expect(buildSoundtrackFileName("   ", 2)).toBe("soundtrack v2.mp3");
  });
});
