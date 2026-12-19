import { useIsSelectedProjectATextToVideoProject } from "@domains/project/useIsSelectedProjectATextToVideoProject";
import { GENERATE_VIDEO_MODELS } from "@home/generate-video/constants";
import { RENDER_MODELS } from "@models/video/constants";
import { minimaxH3MaxModel } from "@models/video/minimaxH3MaxModel";
import { minimaxH3MaxVideoToVideoModel } from "@models/video/minimaxH3MaxVideoToVideoModel";
import { runmuxSeedance2_5Fl2vModel } from "@models/video/runmuxSeedance2_5Fl2vModel";
import { runmuxSeedance2_5FlashModel } from "@models/video/runmuxSeedance2_5FlashModel";
import { runmuxSeedance2_5FlashVideoToVideoModel } from "@models/video/runmuxSeedance2_5FlashVideoToVideoModel";
import { runmuxSeedance2_5Model } from "@models/video/runmuxSeedance2_5Model";
import { runmuxSeedance2_5VideoToVideoModel } from "@models/video/runmuxSeedance2_5VideoToVideoModel";
import { VideoEngine } from "@models/video/types";
import { renderHook } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { useVideoModelsOfSelectedProjectType } from "./useVideoModelsOfSelectedProjectType";

vi.mock("@domains/project/useIsSelectedProjectATextToVideoProject");

const findModelOfSelectedProjectType = (engine: VideoEngine) => {
  const { result } = renderHook(() => useVideoModelsOfSelectedProjectType());
  return result.current.find((model) => model.name === engine);
};

describe("useVideoModelsOfSelectedProjectType", () => {
  test("a Generate video project resolves shared engine names to the Generate video models", () => {
    vi.mocked(useIsSelectedProjectATextToVideoProject).mockReturnValue(true);

    const { result } = renderHook(() => useVideoModelsOfSelectedProjectType());
    expect(result.current.map((model) => model.name)).toEqual([
      ...GENERATE_VIDEO_MODELS
    ]);
    expect(
      findModelOfSelectedProjectType(VideoEngine.runmux_seedance_2_5)
    ).toBe(runmuxSeedance2_5Model);
    expect(
      findModelOfSelectedProjectType(VideoEngine.runmux_seedance_2_5_flash)
    ).toBe(runmuxSeedance2_5FlashModel);
    expect(findModelOfSelectedProjectType(VideoEngine.minimax_h3_max)).toBe(
      minimaxH3MaxModel
    );
    expect(
      findModelOfSelectedProjectType(VideoEngine.runmux_seedance_2_5_fl2v)
    ).toBe(runmuxSeedance2_5Fl2vModel);
  });

  test("a timeline project resolves shared engine names to the video-to-video models", () => {
    vi.mocked(useIsSelectedProjectATextToVideoProject).mockReturnValue(false);

    const { result } = renderHook(() => useVideoModelsOfSelectedProjectType());

    expect(result.current).toBe(RENDER_MODELS);
    expect(
      findModelOfSelectedProjectType(VideoEngine.runmux_seedance_2_5)
    ).toBe(runmuxSeedance2_5VideoToVideoModel);
    expect(
      findModelOfSelectedProjectType(VideoEngine.runmux_seedance_2_5_flash)
    ).toBe(runmuxSeedance2_5FlashVideoToVideoModel);
    expect(findModelOfSelectedProjectType(VideoEngine.minimax_h3_max)).toBe(
      minimaxH3MaxVideoToVideoModel
    );
  });
});
