import { afterEach, expect, it, vi } from "vitest";

import { backendApiClient } from "@/lib/backend-api-client";

import { getRenderMetrics } from "./getRenderMetrics";

afterEach(() => {
  vi.restoreAllMocks();
});

it.each(["image", "video"] as const)(
  "represents a missing optional %s evaluation without a score",
  async (kind) => {
    vi.spyOn(backendApiClient, "get").mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 404,
        data: { error: "No metrics recorded for this asset" }
      }
    });
    await expect(getRenderMetrics("asset", kind)).resolves.toMatchObject({
      status: null,
      score: null,
      scoreByAxis: {}
    });
  }
);

it("preserves an asset lookup failure", async () => {
  const failure = {
    isAxiosError: true,
    response: { status: 404, data: { error: "Asset not found" } }
  };
  vi.spyOn(backendApiClient, "get").mockRejectedValue(failure);
  await expect(getRenderMetrics("missing", "image")).rejects.toBe(failure);
});
