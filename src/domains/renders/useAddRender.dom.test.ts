import { renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { PostRenderParams } from "./api/postRender";
import { useAddRender } from "./useAddRender";

const mocks = vi.hoisted(() => ({ submit: vi.fn(), dismiss: vi.fn() }));
vi.mock("@domains/cloud/useCloudSyncProgressToast", () => ({
  useCloudSyncProgressToast: () => ({
    dismiss: mocks.dismiss,
    onProgress: vi.fn()
  })
}));
vi.mock("@domains/project/useSelectedProjectId", () => ({
  useSelectedProjectId: () => "project"
}));
vi.mock("@domains/shot/useSelectedShotId", () => ({
  useSelectedShotId: () => ({ selectedShotId: "shot" })
}));
vi.mock("@hooks/tracking/trackingUtils", () => ({ trackingUtils: {} }));
vi.mock("./data/usePostRender", () => ({
  usePostRender: () => ({ mutateAsync: mocks.submit })
}));

it("dismisses the progress toast when a Cloud upload fails before reporting done", async () => {
  mocks.submit.mockRejectedValueOnce(new Error("Upload interrupted"));
  const { result } = renderHook(useAddRender);
  await expect(
    result.current.mutateAsync({} as PostRenderParams)
  ).rejects.toThrow("Upload interrupted");
  expect(mocks.dismiss).toHaveBeenCalledOnce();
});
