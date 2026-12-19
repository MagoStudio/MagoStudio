import { describe, expect, it } from "vitest";

import { readTopazUpscaleFactor } from "./readTopazUpscaleFactor";

describe("readTopazUpscaleFactor", () => {
  it.each([
    { storedFactor: "4", expectedFactor: 4 },
    { storedFactor: 4, expectedFactor: 4 },
    { storedFactor: "2", expectedFactor: 2 },
    { storedFactor: undefined, expectedFactor: 2 },
    { storedFactor: "", expectedFactor: 2 },
    { storedFactor: "x4", expectedFactor: 2 }
  ])(
    "reads $storedFactor as $expectedFactor",
    ({ storedFactor, expectedFactor }) => {
      expect(readTopazUpscaleFactor({ upscale_factor: storedFactor })).toBe(
        expectedFactor
      );
    }
  );
});
