import { describe, expect, it } from "vitest";

import { pickShortStoryEntryName } from "./pickShortStoryEntryName";

describe("pickShortStoryEntryName", () => {
  it("keeps the name before the description", () => {
    expect(pickShortStoryEntryName("Pepper, a black cat")).toBe("Pepper");
    expect(pickShortStoryEntryName(" Kitchen ")).toBe("Kitchen");
  });
});
