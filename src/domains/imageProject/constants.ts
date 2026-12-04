import {
  DEFAULT_ASPECT_RATIO_ID,
  ScriptProjectAspectRatioId,
  SheetResolution
} from "@domains/scriptProject/constants";

export const IMAGE_TO_EDIT_ASPECT_RATIO = "auto";
export { MAX_LOCAL_IMAGE_EDIT_INPUTS } from "../../../desktop/shared/localImageEditInputs";

export type ImageProjectAspectRatio =
  | typeof IMAGE_TO_EDIT_ASPECT_RATIO
  | ScriptProjectAspectRatioId;

export const DEFAULT_IMAGE_PROJECT_ASPECT_RATIO: ScriptProjectAspectRatioId =
  DEFAULT_ASPECT_RATIO_ID;

export const IMAGE_PROJECT_IMAGE_RESOLUTION: SheetResolution = "1m";

export const IMAGE_PROJECT_SETTINGS_TABS = ["create", "edit"] as const;

export type ImageProjectSettingsTab =
  (typeof IMAGE_PROJECT_SETTINGS_TABS)[number];
