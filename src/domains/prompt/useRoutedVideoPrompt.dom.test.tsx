import { VideoEngine } from "@models/video/types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "@/queryKeys";

import { useRoutedVideoPrompt } from "./useRoutedVideoPrompt";

const mocks = vi.hoisted(() => ({
  origin: "local",
  settings: vi.fn(),
  mirror: vi.fn(),
  asset: vi.fn(),
  source: vi.fn(),
  cloud: vi.fn(),
  local: vi.fn(),
  onChange: vi.fn()
}));
vi.mock("@domains/project/useSelectedProjectId", () => ({
  useSelectedProjectId: () => "project"
}));
vi.mock("@domains/project/useProject", () => ({
  useProject: () => ({ data: mocks.origin })
}));
vi.mock("@/platform/localDesktop", () => ({
  isLocalApp: true,
  getLocalDesktopApi: () => window.mago
}));
vi.mock("@store/useToast", () => ({
  useToast: () => ({ showToast: vi.fn() })
}));
vi.mock("./api/postAdaptI2vPrompt", () => ({
  postAdaptI2vPrompt: mocks.cloud
}));
vi.mock("./api/markCloudAssetLinkStale", () => ({
  markCloudAssetLinkStale: vi.fn()
}));
vi.mock("@domains/cloud/useCloudSyncProgressToast", () => ({
  useCloudSyncProgressToast: () => ({ onProgress: vi.fn(), dismiss: vi.fn() })
}));
vi.mock("@domains/cloud/backendCloudApi", () => ({
  backendCloudApi: () => ({})
}));
vi.mock("@domains/cloud/mirrorService", () => ({
  ensureCloudImageAsset: mocks.mirror,
  ensureMirroredShot: mocks.source
}));

const subject = (
  engine: VideoEngine | "minimax_h3_local" = VideoEngine.runmux_seedance_2_5,
  video = false,
  images = ["image"]
) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  const hook = renderHook(
    () =>
      useRoutedVideoPrompt({
        value: "Move",
        onChange: mocks.onChange,
        referenceImageAssetIds: images,
        sourceVideoAssetId: video ? "video" : undefined,
        sourceVideoTrackId: video ? "track" : undefined,
        engine,
        aspect: "16:9",
        durationSeconds: 6,
        cloudAudioAssetIds: ["audio"]
      }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      )
    }
  );
  return { ...hook, client };
};
const install = (mode: string) => {
  Object.defineProperty(window, "mago", {
    configurable: true,
    value: {
      account: { mode },
      assets: { get: mocks.asset },
      comfy: { get: mocks.settings },
      vlm: { adaptI2vPrompt: mocks.local }
    }
  });
};
beforeEach(() => {
  vi.resetAllMocks();
  install("cloud");
  mocks.origin = "local";
  mocks.settings.mockResolvedValue({ textModelProvider: "cloud" });
  mocks.local.mockResolvedValue({
    adapted: true,
    adapted_prompt: "Use @Image1"
  });
  mocks.cloud.mockResolvedValue({
    adapted: true,
    adapted_prompt: "Use Image 1 with Audio 1"
  });
  mocks.mirror.mockResolvedValue("cloud-image");
});
afterEach(() => {
  Reflect.deleteProperty(window, "mago");
});

describe("Generate Video and V2V text routing", () => {
  it.each([
    ["cloud", "local", "local"],
    ["offline", "cloud", "local"],
    ["cloud", "local", "cloud"]
  ])(
    "uses local text for %s account, %s preference, %s project",
    async (mode, provider, origin) => {
      mocks.origin = origin;
      install(mode);
      mocks.settings.mockResolvedValue({ textModelProvider: provider });
      const { result } = subject(VideoEngine.runmux_seedance_2_5, true);
      await waitFor(() => expect(result.current.routeLabel).toBe("(local)"));
      await act(() => result.current.adaptPrompt());
      expect(mocks.local).toHaveBeenCalledWith({
        prompt: "Move",
        reference_asset_ids: ["video", "image"],
        engine: "runmux_seedance_2_5",
        duration_s: 6,
        aspect: "16:9",
        audioReferenceCount: 1
      });
      expect(mocks.source).not.toHaveBeenCalled();
      expect(mocks.mirror).not.toHaveBeenCalled();
      expect(mocks.cloud).not.toHaveBeenCalled();
    }
  );
  it("mirrors only local images and restores editor tags on the Cloud path", async () => {
    const { result } = subject(VideoEngine.minimax_h3_max);
    await waitFor(() => expect(result.current.routeLabel).toBe("(cloud)"));
    await act(() => result.current.adaptPrompt());
    expect(mocks.mirror).toHaveBeenCalledTimes(1);
    expect(mocks.cloud).toHaveBeenCalledWith(
      expect.objectContaining({
        reference_asset_ids: ["cloud-image", "audio"],
        engine: "minimax_h3_max"
      })
    );
    expect(mocks.onChange).toHaveBeenCalledWith("Use @Image1 with @Audio1");
    expect(mocks.local).not.toHaveBeenCalled();
  });
  it("uses the canonical H3 adapter for a local render with Cloud text", async () => {
    const { result } = subject("minimax_h3_local");
    await waitFor(() => expect(result.current.isRoutePending).toBe(false));
    await act(() => result.current.adaptPrompt());
    expect(mocks.cloud).toHaveBeenCalledWith(
      expect.objectContaining({ engine: "v9.1.0" })
    );
  });
  it("picks up a saved provider change in the open project", async () => {
    const { result, client } = subject();
    await waitFor(() => expect(result.current.routeLabel).toBe("(cloud)"));
    act(() => {
      client.setQueryData(queryKeys.comfySettings.all, {
        textModelProvider: "local"
      });
    });
    await waitFor(() => expect(result.current.routeLabel).toBe("(local)"));
    await act(() => result.current.adaptPrompt());
    expect(mocks.local).toHaveBeenCalledOnce();
    expect(mocks.mirror).not.toHaveBeenCalled();
    expect(mocks.cloud).not.toHaveBeenCalled();
  });
  it("mirrors only desktop imports in a Cloud project and keeps slot order", async () => {
    mocks.origin = "cloud";
    mocks.asset
      .mockResolvedValueOnce({ data: { cloudMirror: true } })
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValueOnce(null);
    const { result } = subject(VideoEngine.runmux_seedance_2_5, true, [
      "existing",
      "import",
      "native"
    ]);
    await waitFor(() => expect(result.current.isRoutePending).toBe(false));
    await act(() => result.current.adaptPrompt());
    expect(mocks.source).not.toHaveBeenCalled();
    expect(mocks.mirror).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      "import",
      "project",
      expect.any(Function)
    );
    expect(mocks.cloud).toHaveBeenCalledWith(
      expect.objectContaining({
        reference_asset_ids: [
          "video",
          "existing",
          "cloud-image",
          "native",
          "audio"
        ]
      })
    );
  });
  it("passes native Cloud IDs directly", async () => {
    mocks.origin = "cloud";
    const { result } = subject();
    await waitFor(() => expect(result.current.isRoutePending).toBe(false));
    await act(() => result.current.adaptPrompt());
    expect(mocks.cloud).toHaveBeenCalledWith(
      expect.objectContaining({ reference_asset_ids: ["image", "audio"] })
    );
    expect(mocks.mirror).not.toHaveBeenCalled();
  });
  it("never mirrors or runs a model if the preference cannot be loaded", async () => {
    mocks.settings.mockRejectedValue(new Error("offline"));
    const { result } = subject();
    await act(() => result.current.adaptPrompt());
    expect(result.current.isRoutePending).toBe(true);
    expect(mocks.mirror).not.toHaveBeenCalled();
    expect(mocks.cloud).not.toHaveBeenCalled();
    expect(mocks.local).not.toHaveBeenCalled();
  });
});
