import { ProjectSoundtrack } from "@schemas/scriptProject";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { queryKeys } from "@/queryKeys";

import { putProjectSoundtrackPin } from "../api/putProjectSoundtrackPin";

import { usePinSoundtrackVersion } from "./usePinSoundtrackVersion";

vi.mock("../api/putProjectSoundtrackPin", () => ({
  putProjectSoundtrackPin: vi.fn()
}));

const PROJECT_ID = "project-1";

const buildSoundtrackPinnedTo = (pinnedAssetId: string) =>
  ({
    pinned_asset_id: pinnedAssetId,
    versions: []
  }) as unknown as ProjectSoundtrack;

describe("usePinSoundtrackVersion", () => {
  it("keeps the new pin when a soundtrack read started before it lands afterwards", async () => {
    const queryClient = new QueryClient();
    const soundtrackQueryKey =
      queryKeys.projectSoundtrack.byProjectId(PROJECT_ID);
    queryClient.setQueryData(
      soundtrackQueryKey,
      buildSoundtrackPinnedTo("version-1")
    );
    const olderSoundtrackRead = Promise.withResolvers<ProjectSoundtrack>();
    const olderSoundtrackFetch = queryClient
      .fetchQuery({
        queryKey: soundtrackQueryKey,
        queryFn: () => olderSoundtrackRead.promise
      })
      .catch(() => undefined);
    vi.mocked(putProjectSoundtrackPin).mockResolvedValue(
      buildSoundtrackPinnedTo("version-2")
    );
    const { result } = renderHook(() => usePinSoundtrackVersion(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      )
    });

    await act(() =>
      result.current.mutateAsync({
        projectId: PROJECT_ID,
        assetId: "version-2"
      })
    );
    olderSoundtrackRead.resolve(buildSoundtrackPinnedTo("version-1"));
    await act(() => olderSoundtrackFetch);

    expect(
      queryClient.getQueryData<ProjectSoundtrack>(soundtrackQueryKey)
        ?.pinned_asset_id
    ).toBe("version-2");
  });
});
