import { ShortRenderSettings } from "@schemas/short";

import { DEFAULT_SHORT_RENDER_SETTINGS } from "../constants";

const RENDER_SETTING_FIELDS = [
  "render_aspect",
  "render_resolution",
  "crop_aspect",
  "final_resolution"
] as const;

export const listShortRenderSettingsToSend = (
  chosenRenderSettings: ShortRenderSettings
): Partial<ShortRenderSettings> =>
  RENDER_SETTING_FIELDS.some(
    (field) =>
      chosenRenderSettings[field] !== DEFAULT_SHORT_RENDER_SETTINGS[field]
  )
    ? { ...chosenRenderSettings }
    : {};
