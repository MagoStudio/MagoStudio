import { getAdapter } from "@home/components/Navbar/Img2ImgModalV2/adapters";
import { Img2ImgType } from "@home/components/Navbar/Img2ImgModalV2/schemas";
import { RenderMode } from "@hooks/types";
import { Img2ImgSettings } from "@models/img2img/types";

import { ImageProjectAspectRatio, ImageProjectSettingsTab } from "../constants";

import { collectImageProjectInputImageIds } from "./collectImageProjectInputImageIds";
import { resolveTextToImageRender } from "./resolveTextToImageRender";

const IMAGE_PROJECT_RENDER_FILE_TYPE = "png";
const INPUT_IMAGE_FRAME = 0;

type ImageProjectRenderInputs = {
  timelineId: string;
  formValues: Img2ImgType;
  outputSize: [number, number];
  settingsTab: ImageProjectSettingsTab;
  aspectRatio: ImageProjectAspectRatio;
};

type ImageProjectRenderSettings = Partial<Img2ImgSettings> & {
  prompt: string;
  width: number;
  height: number;
  image_project_settings_tab: ImageProjectSettingsTab;
  image_project_aspect_ratio: ImageProjectAspectRatio;
};

export type ImageProjectRenderPayload = {
  timeline_id: string;
  img_file_type: string;
  render_model: string;
  render_mode: RenderMode;
  source_asset?: string;
  frame?: number;
  settings: ImageProjectRenderSettings;
};

export const buildImageProjectRenderPayload = ({
  timelineId,
  formValues,
  outputSize,
  settingsTab,
  aspectRatio
}: ImageProjectRenderInputs): ImageProjectRenderPayload | undefined => {
  const [width, height] = outputSize;
  const prompt = formValues.prompt.trim();
  const [inputImageAssetId, ...additionalReferenceAssetIds] =
    collectImageProjectInputImageIds(formValues);
  const renderTarget = {
    timeline_id: timelineId,
    img_file_type: IMAGE_PROJECT_RENDER_FILE_TYPE,
    render_mode: RenderMode.CREDITS
  };
  const imageProjectSettingsToReuse = {
    image_project_settings_tab: settingsTab,
    image_project_aspect_ratio: aspectRatio
  };

  if (!inputImageAssetId) {
    const textToImageRender = resolveTextToImageRender(formValues, outputSize);
    if (!textToImageRender) return undefined;
    return {
      ...renderTarget,
      render_model: textToImageRender.renderModel,
      settings: {
        prompt,
        width,
        height,
        ...textToImageRender.modelSettings,
        ...imageProjectSettingsToReuse
      }
    };
  }

  return {
    ...renderTarget,
    render_model: formValues.model,
    source_asset: inputImageAssetId,
    frame: INPUT_IMAGE_FRAME,
    settings: {
      prompt,
      width,
      height,
      ...getAdapter(formValues).buildSettings(formValues),
      input_image_id: inputImageAssetId,
      reference_images: additionalReferenceAssetIds,
      ...imageProjectSettingsToReuse
    }
  };
};
