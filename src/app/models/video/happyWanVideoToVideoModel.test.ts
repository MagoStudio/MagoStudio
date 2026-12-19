import { SourceImage } from "@domains/renders/types";
import { getFrameRangeLength } from "@domains/renders/utils/getFrameRangeLength";
import { isVideoModelAvailableForMode } from "@domains/renders/utils/isVideoModelAvailableForMode";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RENDER_MODELS } from "./constants";
import { happyWanVideoToVideoModel } from "./happyWanVideoToVideoModel";
import { VideoEngine } from "./types";
import { flattenSettingsGroups } from "./utils/flattenSettingsGroups";

const FPS = 24;
const FIVE_SECOND_FRAME_RANGE: [number, number] = [0, 5 * FPS - 1];
const audienceOutsideTheTeam = { isTeamMember: false };

const referenceFrames = (count: number): SourceImage[] =>
  Array.from({ length: count }, (_, index) => ({
    asset_id: `image-${index + 1}`,
    type: "reference_frame" as const
  }));

const findSetting = (key: string) =>
  flattenSettingsGroups(happyWanVideoToVideoModel)
    .flatMap((section) => section.settings)
    .find((setting) => setting.key === key);

const validatePrompt = (prompt: string, sources: SourceImage[]) =>
  findSetting("prompt")!.customValidation!(prompt, {}, sources);

describe("happyWanVideoToVideoModel", () => {
  it("sends HappyWan's tags, Prime, sound, the adaptive ratio and no Safety", () => {
    const backendSettings = happyWanVideoToVideoModel.formatValuesForBackend?.(
      {
        mago_engine: VideoEngine.happy_wan,
        prompt: "@Video1 camera, @Image1 and @Image2 meet",
        prime: true,
        generate_audio: false,
        safe_mode: true
      },
      {
        frameRange: FIVE_SECOND_FRAME_RANGE,
        fps: FPS,
        sources: referenceFrames(2)
      }
    );

    expect(backendSettings).toMatchObject({
      mago_engine: VideoEngine.happy_wan,
      prompt: "Video 1 camera, Image 1 and Image 2 meet",
      prime: true,
      generate_audio: true,
      aspect_ratio: "adaptive",
      resolution: "720p",
      durationInSeconds: 5,
      fps: FPS,
      image_ids: ["image-1", "image-2"]
    });
    expect(backendSettings).not.toHaveProperty("safe_mode");
  });

  it("sends standard quality when Prime is not chosen", () => {
    expect(
      happyWanVideoToVideoModel.formatValuesForBackend?.(
        {},
        { frameRange: FIVE_SECOND_FRAME_RANGE, fps: FPS, sources: [] }
      )?.prime
    ).toBe(false);
  });

  it("keeps up to 50 reference images", () => {
    expect(
      happyWanVideoToVideoModel.formatValuesForBackend?.(
        {},
        {
          frameRange: FIVE_SECOND_FRAME_RANGE,
          fps: FPS,
          sources: referenceFrames(52)
        }
      )?.image_ids
    ).toHaveLength(50);
  });

  describe("after the HappyWan discount ends", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(Date.UTC(2026, 11, 20));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it.each([
      { isPrime: false, expectedCredits: 1200 },
      { isPrime: true, expectedCredits: 1344 }
    ])(
      "prices a 5 s 720p range with the track, Prime $isPrime, at $expectedCredits",
      ({ isPrime, expectedCredits }) => {
        expect(
          happyWanVideoToVideoModel.calcEstimatedRenderTime(
            { resolution: "720p", fps: FPS, prime: isPrime },
            getFrameRangeLength(FIVE_SECOND_FRAME_RANGE)
          ).impactToShow
        ).toBe(expectedCredits);
      }
    );
  });

  it("offers Quality and no Safety or Generate audio control", () => {
    expect(findSetting("prime")?.ui).toBe("HappyWanQualitySwitcher");
    expect(findSetting("safe_mode")).toBeUndefined();
    expect(findSetting("generate_audio")).toBeUndefined();
  });

  it("offers Adaptive instead of Seedance's auto", () => {
    const aspectRatioSetting = findSetting("aspect_ratio");
    const aspectRatioValues =
      aspectRatioSetting?.type === "enum"
        ? aspectRatioSetting.options.map((option) => option.value)
        : [];

    expect(aspectRatioValues).toContain("adaptive");
    expect(aspectRatioValues).not.toContain("auto");
  });

  it("flags a two-digit image tag with no image", () => {
    expect(validatePrompt("@Image1 then @Image12", referenceFrames(1))).toBe(
      "Please add @Image12 or remove it from your prompt"
    );
  });

  it("accepts a prompt that cites every image", () => {
    expect(
      validatePrompt("@Image1 meets @Image2", referenceFrames(2))
    ).toBeNull();
  });

  it("is shown in the timeline model picker", () => {
    expect(
      RENDER_MODELS.filter((model) =>
        isVideoModelAvailableForMode(model, "normal", audienceOutsideTheTeam)
      ).some((model) => model.name === VideoEngine.happy_wan)
    ).toBe(true);
  });

  it("is not offered in Unlimited mode", () => {
    expect(happyWanVideoToVideoModel.modeAvailability).toEqual({
      isRelaxedModeAvailable: false
    });
  });

  it("restores @ tags for the stored reference images and the Shot's video on reuse", () => {
    expect(
      happyWanVideoToVideoModel.formatValuesForFrontend?.({
        prompt: "Use Video 1 for motion and Image 1 for style",
        image_ids: ["image-1"]
      })
    ).toMatchObject({
      prompt: "Use @Video1 for motion and @Image1 for style"
    });
  });

  it("leaves an Image slot without a stored reference image plain on reuse", () => {
    expect(
      happyWanVideoToVideoModel.formatValuesForFrontend?.({
        prompt: "Image 1 and Image 2 meet Audio 1",
        image_ids: ["image-1"]
      })
    ).toMatchObject({ prompt: "@Image1 and Image 2 meet Audio 1" });
  });

  it("keeps a reused prompt that already has @ tags unchanged", () => {
    expect(
      happyWanVideoToVideoModel.formatValuesForFrontend?.({
        prompt: "Use @Video1 and Image 1",
        image_ids: ["image-1"]
      })
    ).toMatchObject({ prompt: "Use @Video1 and Image 1" });
  });
});
