import type { Tool } from "@hooks/tool/parseTool";
import { VideoEngine, type VideoSettings } from "@models/video/types";
import { act, renderHook } from "@testing-library/react";
import { baseUser } from "@tests/factories/user";
import { useAtomValue, useSetAtom } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const toolUnderTest = vi.hoisted(() => ({ current: "render-video" as Tool }));

vi.mock("@platform/identity", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@platform/identity")>()),
  useUser: () => ({ user: baseUser })
}));
vi.mock("@domains/project/useSelectedProjectId", () => ({
  useSelectedProjectId: () => "project"
}));
vi.mock("@domains/shot/useSelectedShotId", () => ({
  useSelectedShotId: () => ({ selectedShotId: "shot" })
}));
vi.mock("@hooks/tool/useTool", () => ({
  useTool: () => ({ tool: toolUnderTest.current })
}));

const useDesktopAccount = (mode: "cloud" | "local") =>
  vi.stubGlobal("mago", { account: { mode } });

const saveDraft = (engine: VideoEngine, mode: "render" | "upscale") =>
  localStorage.setItem(
    `render-settings-${baseUser.id}-project-shot-${mode}`,
    JSON.stringify({
      selectedModelName: engine,
      values: { mago_engine: engine, prompt: "a watercolor city" },
      sources: []
    })
  );

const openRenderSettings = async () => {
  vi.resetModules();
  const { useRenderSettingsAtoms } = await import("./renderSettingsStore");
  const { useShotCrop } = await import("./cropStore");
  return renderHook(() => {
    const atoms = useRenderSettingsAtoms();
    return {
      selectedModel: useAtomValue(atoms.selectedModelAtom),
      crop: useShotCrop().crop,
      values: useAtomValue(atoms.renderSettingsValuesAtom),
      loadSettings: useSetAtom(atoms.loadSettingsAtom)
    };
  }).result;
};

beforeEach(() => {
  localStorage.clear();
  toolUnderTest.current = "render-video";
});
afterEach(() => vi.unstubAllGlobals());

describe("desktop render settings without the hidden Mago render engines", () => {
  it.each([
    ["cloud", VideoEngine.happy_wan],
    ["local", VideoEngine.minimax_h3_local]
  ] as const)(
    "moves a saved Style Transfer draft of a %s account to %s and keeps the prompt",
    async (accountMode, expectedEngine) => {
      useDesktopAccount(accountMode);
      saveDraft(VideoEngine.V5_0_0, "render");

      const settings = await openRenderSettings();

      expect(settings.current.selectedModel.name).toBe(expectedEngine);
      expect(settings.current.values.prompt).toBe("a watercolor city");
    }
  );

  it.each([
    ["cloud", VideoEngine.topaz_precision],
    ["local", VideoEngine.ltx_2_3_spatial_upscaler]
  ] as const)(
    "upscales with an available engine by default for a %s account",
    async (accountMode, expectedEngine) => {
      useDesktopAccount(accountMode);
      toolUnderTest.current = "upscale";

      const settings = await openRenderSettings();

      expect(settings.current.selectedModel.name).toBe(expectedEngine);
    }
  );

  it("moves a saved V7 upscale draft to the default upscaler", async () => {
    useDesktopAccount("cloud");
    toolUnderTest.current = "upscale";
    saveDraft(VideoEngine.V7_0_0, "upscale");

    const settings = await openRenderSettings();

    expect(settings.current.selectedModel.name).toBe(
      VideoEngine.topaz_precision
    );
  });

  it.each([
    ["cloud", VideoEngine.happy_wan],
    ["local", VideoEngine.minimax_h3_local]
  ] as const)(
    "reuses a retired render's prompt and Shot crop on a %s account",
    async (mode, expectedEngine) => {
      useDesktopAccount(mode);
      const settings = await openRenderSettings();
      const { RENDER_MODELS } = await import("@models/video/constants");

      act(() =>
        settings.current.loadSettings({
          values: {
            mago_engine: VideoEngine.V5_0_0,
            prompt: "a paper boat",
            crop_coordinates: { top_left: [48, 27], bottom_right: [480, 270] },
            source_video_dimensions: [960, 540]
          } as unknown as VideoSettings,
          targetTool: "render-video",
          videoModelsOfProjectType: RENDER_MODELS
        })
      );

      expect(settings.current.selectedModel.name).toBe(expectedEngine);
      expect(settings.current.values.prompt).toBe("a paper boat");
      expect(settings.current.crop).toEqual({
        x: 0.05,
        y: 0.05,
        width: 0.45,
        height: 0.45
      });
      expect(settings.current.values.crop_coordinates).toBeUndefined();
      expect(settings.current.values.source_video_dimensions).toBeUndefined();
    }
  );
});
