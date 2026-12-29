import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { type ReactNode } from "react";
import { expect, it, vi } from "vitest";

import { useTimelineSoundtrack } from "./useTimelineSoundtrack";

const state = vi.hoisted(() => ({ origin: "local", compose: vi.fn() }));
vi.mock("@domains/project/useProject", () => ({
  useProject: () => ({ data: { origin: state.origin } })
}));
vi.mock("@domains/scriptProject/useProjectCut", () => ({
  useProjectCut: () => ({})
}));
vi.mock("@domains/scriptProject/useProjectSoundtrack", () => ({
  useProjectSoundtrack: () => ({
    data: {
      versions: [],
      default_duration_s: 16,
      min_duration_s: 3,
      max_duration_s: 600
    }
  })
}));
vi.mock("@domains/scriptProject/useComposeSoundtrack", () => ({
  useComposeSoundtrack: () => ({ mutate: state.compose })
}));

it.each([
  ["local", 12.5],
  ["cloud", 16]
] as const)(
  "shows and composes the %s cut at the same duration",
  (origin, seconds) => {
    state.origin = origin;
    const client = new QueryClient();
    const { result } = renderHook(
      () =>
        useTimelineSoundtrack({
          projectId: "film",
          visibleShotCount: 2,
          totalDurationFrames: 300
        }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        )
      }
    );
    expect(result.current.soundtrack?.default_duration_s).toBe(seconds);
    result.current.generateSoundtrackForWholeCut();
    expect(state.compose).toHaveBeenLastCalledWith(
      expect.objectContaining({ durationSeconds: seconds })
    );
  }
);
