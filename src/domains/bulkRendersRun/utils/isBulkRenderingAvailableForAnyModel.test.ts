import { RENDER_MODELS } from "@models/video/constants";
import { VideoModelDefinition } from "@models/video/types";
import { describe, expect, it } from "vitest";

import { isBulkRenderingAvailableForAnyModel } from "./isBulkRenderingAvailableForAnyModel";

const teamAudience = { isTeamMember: true };

const withBulkRendering = (
  model: VideoModelDefinition,
  status: VideoModelDefinition["status"]
): VideoModelDefinition => ({
  ...model,
  status,
  capabilities: { ...model.capabilities, supportsBulkRendering: true }
});

describe("isBulkRenderingAvailableForAnyModel", () => {
  it("is false today, since only hidden Mago render engine models support bulk rendering", () => {
    expect(
      isBulkRenderingAvailableForAnyModel(RENDER_MODELS, teamAudience)
    ).toBe(false);
  });

  it("is true once a visible model supports bulk rendering", () => {
    const visibleBulkModel = withBulkRendering(RENDER_MODELS[0]!, "active");

    expect(
      isBulkRenderingAvailableForAnyModel([visibleBulkModel], teamAudience)
    ).toBe(true);
  });

  it("ignores a hidden model that supports bulk rendering", () => {
    const hiddenBulkModel = withBulkRendering(RENDER_MODELS[0]!, "hidden");

    expect(
      isBulkRenderingAvailableForAnyModel([hiddenBulkModel], teamAudience)
    ).toBe(false);
  });
});
