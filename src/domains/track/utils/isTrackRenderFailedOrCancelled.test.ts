import { AssetStatus } from "@schemas/asset";
import { Layer } from "@schemas/layer";
import { describe, expect, it } from "vitest";

import { isTrackRenderFailedOrCancelled } from "./isTrackRenderFailedOrCancelled";

const trackWithRenderStatus = (renderStatus: AssetStatus | undefined) =>
  ({
    clips: [{ asset: { data: { queue_status: renderStatus } } }]
  }) as unknown as Layer;

describe("isTrackRenderFailedOrCancelled", () => {
  it.each([AssetStatus.ERROR, AssetStatus.CANCELLED])(
    "is true for a %s render",
    (renderStatus) => {
      expect(
        isTrackRenderFailedOrCancelled(trackWithRenderStatus(renderStatus))
      ).toBe(true);
    }
  );

  it.each([
    AssetStatus.FINISHED,
    AssetStatus.INQUEUE,
    AssetStatus.INPROGRESS,
    AssetStatus.PENDING,
    AssetStatus.PAUSED
  ])("is false for a %s render", (renderStatus) => {
    expect(
      isTrackRenderFailedOrCancelled(trackWithRenderStatus(renderStatus))
    ).toBe(false);
  });

  it("is false for a take whose render has no status yet", () => {
    expect(
      isTrackRenderFailedOrCancelled(trackWithRenderStatus(undefined))
    ).toBe(false);
  });

  it("is false when there is no take", () => {
    expect(isTrackRenderFailedOrCancelled(undefined)).toBe(false);
  });
});
