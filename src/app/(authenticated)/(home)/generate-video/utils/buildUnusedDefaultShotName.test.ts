import { describe, expect, it } from "vitest";

import { buildUnusedDefaultShotName } from "./buildUnusedDefaultShotName";

const buildDefaultShotName = (shotNumber: number) => `Shot ${shotNumber}`;

describe("buildUnusedDefaultShotName", () => {
  it("numbers the new Shot after the existing ones", () => {
    expect(
      buildUnusedDefaultShotName({
        existingShotNames: ["Default Timeline", "Shot 2"],
        buildDefaultShotName
      })
    ).toBe("Shot 3");
  });

  it("skips a number whose name is still taken after a deletion", () => {
    expect(
      buildUnusedDefaultShotName({
        existingShotNames: ["Shot 1", "Shot 3"],
        buildDefaultShotName
      })
    ).toBe("Shot 4");
  });

  it("names the first Shot of an empty project Shot 1", () => {
    expect(
      buildUnusedDefaultShotName({
        existingShotNames: [],
        buildDefaultShotName
      })
    ).toBe("Shot 1");
  });
});
