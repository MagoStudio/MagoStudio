import { describe, expect, it } from "vitest";

import { happyHorse1Model } from "../happyHorse1Model";
import { happyWanVideoToVideoModel } from "../happyWanVideoToVideoModel";
import { minimaxH3MaxVideoToVideoModel } from "../minimaxH3MaxVideoToVideoModel";
import { runmuxSeedance2_5FlashVideoToVideoModel } from "../runmuxSeedance2_5FlashVideoToVideoModel";
import { runmuxSeedance2_5VideoToVideoModel } from "../runmuxSeedance2_5VideoToVideoModel";
import { seedance2_5Model } from "../seedance2_5Model";
import { seedance2Model } from "../seedance2Model";

import { findEditedFrameReferenceImageBudget } from "./findEditedFrameReferenceImageBudget";

describe("findEditedFrameReferenceImageBudget", () => {
  it.each([
    { model: happyWanVideoToVideoModel, referenceImageBudget: 50 },
    { model: runmuxSeedance2_5VideoToVideoModel, referenceImageBudget: 9 },
    { model: runmuxSeedance2_5FlashVideoToVideoModel, referenceImageBudget: 9 },
    { model: minimaxH3MaxVideoToVideoModel, referenceImageBudget: 9 },
    { model: seedance2Model, referenceImageBudget: 9 },
    { model: seedance2_5Model, referenceImageBudget: 9 }
  ])(
    "returns $referenceImageBudget for $model.name, which has a Modify frame button beside its reference images",
    ({ model, referenceImageBudget }) => {
      expect(findEditedFrameReferenceImageBudget(model)).toBe(
        referenceImageBudget
      );
    }
  );

  it("returns undefined for a model without that button", () => {
    expect(
      findEditedFrameReferenceImageBudget(happyHorse1Model)
    ).toBeUndefined();
  });
});
