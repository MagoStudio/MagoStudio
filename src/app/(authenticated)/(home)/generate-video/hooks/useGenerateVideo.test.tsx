import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useGenerateVideo } from "./useGenerateVideo";

const mocks = vi.hoisted(() => ({
  addRender: vi.fn(),
  deleteTrack: vi.fn(),
  fetchProject: vi.fn()
}));

vi.mock("@domains/shot/useSelectedShotId", () => ({
  useSelectedShotId: () => ({ selectedShotId: "shot" })
}));
vi.mock("@platform/identity", () => ({
  useUser: () => ({ user: { id: "local", emailAddresses: [] } })
}));
vi.mock("@domains/renders/useDraftRenderOptions", () => ({
  useDraftRenderOptions: () => ({})
}));
vi.mock("@/platform/localDesktop", () => ({ isLocalApp: true }));
vi.mock("@domains/project/fetchProject", () => ({
  fetchProject: mocks.fetchProject
}));
vi.mock("@domains/project/useSelectedProjectId", () => ({
  useSelectedProjectId: () => "project"
}));
vi.mock("@domains/renders/useAddRender", () => ({
  useAddRender: () => ({ mutateAsync: mocks.addRender })
}));
vi.mock("@domains/renders/useHandleRenderSubmitError", () => ({
  useHandleRenderSubmitError: () => () => true
}));
vi.mock(
  "@domains/scriptProject/useIsRunmuxSafeModeOptOutAvailableForUser",
  () => ({
    useIsRunmuxSafeModeOptOutAvailableForUser: () => false
  })
);
vi.mock("@domains/track/useAddRenderTrackToShot", () => ({
  useAddRenderTrackToShot: () => ({
    addRenderTrackToShot: async () => ({ id: "take" })
  })
}));
vi.mock("@domains/track/useDeleteTrack", () => ({
  useDeleteTrack: () => ({ mutateAsync: mocks.deleteTrack })
}));
vi.mock("@store/renderSettingsStore", async () => {
  const { atom } = await import("jotai");
  const sourcesAtom = atom([]);
  return { useRenderSettingsAtoms: () => ({ sourcesAtom }) };
});
vi.mock("@store/useToast", () => ({
  useToast: () => ({ showToast: vi.fn() })
}));
vi.mock("./useAvailableGenerateVideoModels", () => ({
  useAvailableGenerateVideoModels: () => ["minimax_h3_local"]
}));
vi.mock("./useGenerateVideoShotId", () => ({
  useGenerateVideoShotId: () => "shot"
}));

describe("Generate Video after a failed local submission", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    { clips: [], shouldDelete: true },
    { clips: [{ id: "persisted-clip" }], shouldDelete: false }
  ])(
    "removes the take only when the library shows it is empty ($shouldDelete)",
    async ({ clips, shouldDelete }) => {
      mocks.addRender.mockRejectedValue(
        new Error("Local render could not be submitted or reloaded")
      );
      mocks.fetchProject.mockResolvedValue({
        timelines: [
          { id: "shot", layers: [{ id: "take", active: true, clips }] }
        ]
      });
      const queryClient = new QueryClient();
      const wrapper = ({ children }: PropsWithChildren) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      );
      const { result } = renderHook(() => useGenerateVideo(), { wrapper });

      await act(() =>
        result.current.generateVideo({
          model: "minimax_h3_local",
          prompt: "A test scene",
          resolution: "720p",
          aspectRatio: "16:9",
          durationSeconds: 5,
          isSafetyOn: true,
          isDraftModeOn: false,
          isHappyWanPrimeSelected: false
        })
      );

      expect(mocks.fetchProject).toHaveBeenCalledWith("project");
      if (shouldDelete)
        expect(mocks.deleteTrack).toHaveBeenCalledWith({
          projectId: "project",
          shotId: "shot",
          trackId: "take"
        });
      else expect(mocks.deleteTrack).not.toHaveBeenCalled();
    }
  );
});
