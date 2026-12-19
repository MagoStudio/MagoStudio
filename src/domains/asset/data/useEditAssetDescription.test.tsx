import {
  InvalidateQueryFilters,
  Query,
  QueryClient,
  QueryClientProvider
} from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { queryKeys } from "@/queryKeys";

import { useEditAssetDescription } from "./useEditAssetDescription";

vi.mock("../api/putAssetDescription", () => ({
  putAssetDescription: vi.fn().mockResolvedValue(undefined)
}));

const PROJECT_ID = "project-1";

/** The project-state refetch resolves when the test says so; every other
 * invalidation (a slow sheet estimate, say) never does. */
const renderWithSlowRefetches = () => {
  const queryClient = new QueryClient();
  let finishProjectStateRefetch = () => {};
  const invalidateSpy = vi
    .spyOn(queryClient, "invalidateQueries")
    .mockImplementation((filters?: InvalidateQueryFilters) =>
      filters?.exact
        ? new Promise<void>((resolve) => (finishProjectStateRefetch = resolve))
        : new Promise<void>(() => {})
    );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useEditAssetDescription(PROJECT_ID), {
    wrapper
  });
  return {
    result,
    invalidateSpy,
    finishProjectStateRefetch: () => finishProjectStateRefetch()
  };
};

const fakeQuery = (queryKey: readonly unknown[]) =>
  ({ queryKey }) as unknown as Query;

describe("useEditAssetDescription", () => {
  it("stays pending until the project state has refetched, so the editor never reopens on the old caption", async () => {
    const { result, invalidateSpy, finishProjectStateRefetch } =
      renderWithSlowRefetches();
    const onSuccess = vi.fn();

    act(() =>
      result.current.mutate(
        { assetId: "asset-1", description: "edited" },
        { onSuccess }
      )
    );

    await waitFor(() =>
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: queryKeys.projectState.byProjectId(PROJECT_ID),
        exact: true
      })
    );
    expect(result.current.isPending).toBe(true);
    expect(onSuccess).not.toHaveBeenCalled();

    await act(async () => finishProjectStateRefetch());

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(result.current.isPending).toBe(false);
  });

  it("does not wait on the rest of the project state, which refreshes in the background without refetching the awaited query twice", async () => {
    const { result, invalidateSpy, finishProjectStateRefetch } =
      renderWithSlowRefetches();

    act(() =>
      result.current.mutate({ assetId: "asset-1", description: "edited" })
    );
    await waitFor(() => expect(invalidateSpy).toHaveBeenCalledTimes(2));
    await act(async () => finishProjectStateRefetch());

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const backgroundFilters = invalidateSpy.mock.calls
      .map(([filters]) => filters)
      .find((filters) => !filters?.exact);
    expect(backgroundFilters?.queryKey).toEqual(queryKeys.projectState.all);
    const isRefreshedInBackground = (queryKey: readonly unknown[]) =>
      backgroundFilters?.predicate?.(fakeQuery(queryKey));
    expect(
      isRefreshedInBackground(queryKeys.projectState.sheetsDryRun(PROJECT_ID))
    ).toBe(true);
    expect(
      isRefreshedInBackground(queryKeys.projectState.byProjectId(PROJECT_ID))
    ).toBe(false);
  });
});
