import { VideoSettings } from "@models/video/types";
import { toPositiveSettingNumber } from "@models/video/utils/toPositiveSettingNumber";

export const TOPAZ_UPSCALE_FACTOR_SETTING_KEY = "upscale_factor";
export const TOPAZ_DEFAULT_UPSCALE_FACTOR = 2;

export const readTopazUpscaleFactor = (settings: VideoSettings): number =>
  toPositiveSettingNumber(
    settings[TOPAZ_UPSCALE_FACTOR_SETTING_KEY],
    TOPAZ_DEFAULT_UPSCALE_FACTOR
  );
