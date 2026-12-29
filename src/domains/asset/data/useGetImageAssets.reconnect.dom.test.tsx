import {
  onlineManager,
  QueryClient,
  QueryClientProvider
} from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { PropsWithChildren } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { getImageAsset } = vi.hoisted(() => ({ getImageAsset: vi.fn() }));
vi.mock("../api/getImageAsset", () => ({ getImageAsset }));

import { useGetImageAssets } from "./useGetImageAssets";

describe("useGetImageAssets after a network drop", () => {
  afterEach(() => onlineManager.setOnline(true));

  it("loads the images it could not read while offline", async () => {
    const cloudImage = { asset: { id: "cloud-image" } };
    getImageAsset
      .mockRejectedValueOnce(new Error("Network Error"))
      .mockResolvedValue(cloudImage);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { networkMode: "always" } }
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    onlineManager.setOnline(false);
    const { result } = renderHook(
      () => useGetImageAssets({ assetIds: ["cloud-image"] }),
      { wrapper }
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual([undefined]);

    onlineManager.setOnline(true);

    await waitFor(() => expect(result.current.data).toEqual([cloudImage]));
  });
});
