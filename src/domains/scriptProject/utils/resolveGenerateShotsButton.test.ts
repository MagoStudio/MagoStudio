import { describe, expect, it } from "vitest";

import { resolveGenerateShotsButton } from "./resolveGenerateShotsButton";

describe("resolveGenerateShotsButton", () => {
  it("offers only new voices when nothing needs rendering", () => {
    expect(
      resolveGenerateShotsButton({ staleShotCount: 0, revoiceSceneCount: 2 })
    ).toEqual({
      isOnlyRevoicing: true,
      labelKey: "script_project.regenerate_voices_button.label",
      countKey: "script_project.regenerate_voices_button.count",
      countValues: { count: 2 }
    });
  });

  it("counts the new voices beside the renders, pluralised on the voices", () => {
    expect(
      resolveGenerateShotsButton({ staleShotCount: 3, revoiceSceneCount: 1 })
    ).toMatchObject({
      isOnlyRevoicing: false,
      countKey: "script_project.generate_shots_button.count_with_voices",
      countValues: { shots: 3, count: 1 }
    });
  });

  it("is the plain Generate count without voices to redo", () => {
    expect(
      resolveGenerateShotsButton({ staleShotCount: 3, revoiceSceneCount: 0 })
    ).toMatchObject({
      countKey: "script_project.generate_shots_button.count",
      countValues: { count: 3 }
    });
  });
});
