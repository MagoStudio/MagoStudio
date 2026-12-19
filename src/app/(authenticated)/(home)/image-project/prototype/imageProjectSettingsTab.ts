import {
  DEFAULT_IMAGE_PROJECT_ASPECT_RATIO,
  IMAGE_TO_EDIT_ASPECT_RATIO,
  ImageProjectAspectRatio,
  ImageProjectSettingsTab
} from "@domains/imageProject/constants";
import {
  DEFAULT_IMAGE_EDIT_MODEL,
  Img2ImgType
} from "@home/components/Navbar/Img2ImgModalV2/schemas";

export type { ImageProjectSettingsTab };

export const DEFAULT_IMAGE_PROJECT_SETTINGS_TAB: ImageProjectSettingsTab =
  "create";

export const IMAGE_MODELS_BY_SETTINGS_TAB: Record<
  ImageProjectSettingsTab,
  Img2ImgType["model"][]
> = {
  create: [
    "seedream_5_pro",
    "gpt_image_2_6",
    "gpt_image_2_5_azure",
    "nanobanana_2"
  ],
  edit: [
    "seedream_5_pro",
    "gpt_image_2_6",
    "gpt_image_2_5_azure",
    "nanobanana_2"
  ]
};

export const DEFAULT_IMAGE_MODEL_BY_SETTINGS_TAB: Record<
  ImageProjectSettingsTab,
  Img2ImgType["model"]
> = {
  create: DEFAULT_IMAGE_EDIT_MODEL,
  edit: DEFAULT_IMAGE_EDIT_MODEL
};

export const DEFAULT_ASPECT_RATIO_BY_SETTINGS_TAB: Record<
  ImageProjectSettingsTab,
  ImageProjectAspectRatio
> = {
  create: DEFAULT_IMAGE_PROJECT_ASPECT_RATIO,
  edit: IMAGE_TO_EDIT_ASPECT_RATIO
};
