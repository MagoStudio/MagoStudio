import { estimateTopazUpscalerRenderCredits } from "@domains/renders/utils/estimateTopazUpscalerRenderCredits";
import {
  CalcEstimatedRenderTimeFunction,
  ModelCategory,
  PrepareRenderSettingsContext,
  RenderDurationLimits,
  VideoEngine,
  VideoModelDefinition,
  VideoSettings
} from "@models/video/types";
import {
  readTopazUpscaleFactor,
  TOPAZ_DEFAULT_UPSCALE_FACTOR,
  TOPAZ_UPSCALE_FACTOR_SETTING_KEY
} from "@models/video/utils/readTopazUpscaleFactor";
import { toPositiveSettingNumber } from "@models/video/utils/toPositiveSettingNumber";

const TOPAZ_MIN_DURATION_SECONDS = 1;
const TOPAZ_MAX_DURATION_SECONDS = 300;
const TOPAZ_DEFAULT_RENDER_SECONDS = 5;

const calcEstimatedRenderTime: CalcEstimatedRenderTimeFunction = (
  renderSettings,
  frameRangeLength
) => {
  const fps = toPositiveSettingNumber(renderSettings.fps);

  return {
    impactToShow: estimateTopazUpscalerRenderCredits({
      sourceWidth: toPositiveSettingNumber(renderSettings.width),
      sourceHeight: toPositiveSettingNumber(renderSettings.height),
      upscaleFactor: readTopazUpscaleFactor(renderSettings),
      billedSeconds: fps > 0 ? frameRangeLength / fps : 0,
      sourceFps: toPositiveSettingNumber(renderSettings.input_video_fps)
    })
  };
};

const formatValuesForBackend = (
  settings: VideoSettings,
  context: PrepareRenderSettingsContext
): VideoSettings => {
  const {
    width: _sourceWidth,
    height: _sourceHeight,
    output_width: _outputWidth,
    output_height: _outputHeight,
    prompt: _prompt,
    ...settingsWithoutSize
  } = settings;

  return {
    ...settingsWithoutSize,
    [TOPAZ_UPSCALE_FACTOR_SETTING_KEY]: readTopazUpscaleFactor(settings),
    fps: context.fps
  };
};

const formatValuesForFrontend = (values: VideoSettings): VideoSettings => ({
  ...values,
  [TOPAZ_UPSCALE_FACTOR_SETTING_KEY]: String(readTopazUpscaleFactor(values))
});

export const topazPrecisionUpscalerRenderModel: VideoModelDefinition = {
  name: VideoEngine.topaz_precision,
  capabilities: {},
  displayName: "Topaz Upscaler",
  description: "Sharp, faithful upscale by Topaz",
  type: "render",
  status: "active",
  category: ModelCategory.UPSCALE,
  modeAvailability: {
    isRelaxedModeAvailable: false
  },
  disableDownload: ["frames", "video+frames"],
  calcEstimatedRenderTime,
  renderDurationLimits: {
    defaultFrameRange: {
      defaultRenderSeconds: TOPAZ_DEFAULT_RENDER_SECONDS,
      testRenderSeconds: TOPAZ_MIN_DURATION_SECONDS
    },
    modelLimits: {
      minSeconds: TOPAZ_MIN_DURATION_SECONDS,
      maxSeconds: TOPAZ_MAX_DURATION_SECONDS
    }
  } satisfies RenderDurationLimits,
  isSourceImageRequired: false,
  isWanModel: false,
  settingsGroups: [
    {
      name: "Basic",
      level: "main",
      sections: [
        {
          name: undefined,
          settings: [
            {
              key: TOPAZ_UPSCALE_FACTOR_SETTING_KEY,
              type: "enum",
              label: "Upscale factor",
              tooltip:
                "Choose the upscaling factor. x2 doubles the resolution, x4 quadruples it.",
              ui: "SelectInput",
              options: [
                { value: "2", label: "x2" },
                { value: "4", label: "x4" }
              ],
              defaultValue: String(TOPAZ_DEFAULT_UPSCALE_FACTOR)
            }
          ]
        }
      ]
    }
  ],
  formatValuesForBackend,
  formatValuesForFrontend
};
