import type { Short } from "@schemas/short";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "@/queryKeys";

import { fetchShort } from "../api/fetchShort";

import { useShort } from "./useShort";

vi.mock("../api/fetchShort", () => ({ fetchShort: vi.fn() }));

const SHORT_ID = "short-1";

const buildShortWithPipelineStatus = (status: Short["pipeline"]["status"]) =>
  ({ cast: [], pipeline: { status } }) as unknown as Short;

const renderShortWithSoundtrackCached = async () => {
  const queryClient = new QueryClient();
  const soundtrackQueryKey = queryKeys.projectSoundtrack.byProjectId(SHORT_ID);
  queryClient.setQueryData(soundtrackQueryKey, { default_duration_s: 0 });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useShort(SHORT_ID), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  return {
    refetchShort: () => act(() => result.current.refetch()),
    isSoundtrackMarkedForRefetch: () =>
      queryClient.getQueryState(soundtrackQueryKey)?.isInvalidated
  };
};

describe("useShort", () => {
  beforeEach(() => vi.mocked(fetchShort).mockReset());

  it("refetches the soundtrack when the run ends, since the video's length is known by then", async () => {
    vi.mocked(fetchShort).mockResolvedValueOnce(
      buildShortWithPipelineStatus("running")
    );
    const { refetchShort, isSoundtrackMarkedForRefetch } =
      await renderShortWithSoundtrackCached();
    vi.mocked(fetchShort).mockResolvedValue(
      buildShortWithPipelineStatus("done")
    );

    await refetchShort();

    expect(isSoundtrackMarkedForRefetch()).toBe(true);
  });

  it("leaves the soundtrack alone while the run's status stays the same", async () => {
    vi.mocked(fetchShort).mockResolvedValue(
      buildShortWithPipelineStatus("running")
    );
    const { refetchShort, isSoundtrackMarkedForRefetch } =
      await renderShortWithSoundtrackCached();

    await refetchShort();

    expect(isSoundtrackMarkedForRefetch()).toBe(false);
  });
});
