import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { type ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";

import { backendApiClient } from "@/lib/backend-api-client";

import { useAddRenderTrackToShot } from "./useAddRenderTrackToShot";

vi.mock("@/platform/localDesktop", () => ({
  isLocalApp: true,
  getLocalDesktopApi: () => window.mago
}));
vi.mock("@hooks/tracking/trackingUtils", () => ({
  trackingUtils: { trackActions: { create: vi.fn() } }
}));
vi.mock("@domains/scriptProject/syncCloudScriptProjects", () => ({
  syncCloudProjectMetadata: vi.fn().mockResolvedValue(undefined)
}));

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(window, "mago");
});

it("creates the Text to Video Render Track in its desktop cloud project", async () => {
  const projectId = "cloud-project";
  const layer = { id: "cloud-layer", timeline_id: "shot" };
  const createLocal = vi.fn();
  Object.defineProperty(window, "mago", {
    configurable: true,
    value: {
      projects: {
        get: async () => ({ origin: "cloud", timelines: [{ layers: [layer] }] })
      },
      tracks: { create: createLocal }
    }
  });
  const post = vi
    .spyOn(backendApiClient, "post")
    .mockResolvedValue({ data: layer });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useAddRenderTrackToShot(projectId), {
    wrapper
  });
  await act(async () => {
    expect(
      await result.current.addRenderTrackToShot({
        shotId: "shot",
        trackName: "Take"
      })
    ).toEqual(layer);
  });
  expect(post).toHaveBeenCalledWith(
    "/layers",
    expect.objectContaining({ timeline_id: "shot", type: "RENDER" })
  );
  expect(createLocal).not.toHaveBeenCalled();
});
