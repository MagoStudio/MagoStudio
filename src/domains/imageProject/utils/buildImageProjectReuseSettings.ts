import { resolveLegacyImageModel } from "@domains/renders/utils/resolveLegacyImageModel";
import {
  isLocalSheetRenderModel,
  LocalSheetRenderModel,
  SCRIPT_PROJECT_ASPECT_RATIOS
} from "@domains/scriptProject/constants";
import { parseSettingsToImg2ImgForm } from "@home/components/Navbar/Img2ImgModalV2/Img2imgModalHistory/helpers/parseSettingsToImg2ImgForm";
import {
  Img2ImgType,
  ModelSchemaMap
} from "@home/components/Navbar/Img2ImgModalV2/schemas";
import { ZodError } from "zod";

import {
  DEFAULT_IMAGE_PROJECT_ASPECT_RATIO,
  IMAGE_PROJECT_SETTINGS_TABS,
  IMAGE_TO_EDIT_ASPECT_RATIO,
  ImageProjectAspectRatio,
  ImageProjectSettingsTab
} from "../constants";

const TEXT_TO_IMAGE_RENDER_MODEL_SUFFIX = "_t2i";
const ASPECT_RATIO_MATCH_TOLERANCE = 0.02;

export type ImageProjectReuseSettings = {
  formValues: Img2ImgType;
  localModel?: LocalSheetRenderModel;
  settingsTab: ImageProjectSettingsTab;
  aspectRatio: ImageProjectAspectRatio;
};

const isImg2ImgModel = (model: string): model is Img2ImgType["model"] =>
  model in ModelSchemaMap;

const isImageProjectSettingsTab = (
  value: unknown
): value is ImageProjectSettingsTab =>
  IMAGE_PROJECT_SETTINGS_TABS.some((settingsTab) => settingsTab === value);

const isAspectRatioOfferedOnSettingsTab = (
  value: unknown,
  settingsTab: ImageProjectSettingsTab
): value is ImageProjectAspectRatio =>
  (value === IMAGE_TO_EDIT_ASPECT_RATIO && settingsTab === "edit") ||
  SCRIPT_PROJECT_ASPECT_RATIOS.some((ratio) => ratio.id === value);

const resolveEditModelOfRender = (renderModel: unknown): string | undefined => {
  if (typeof renderModel !== "string") return undefined;
  const editRenderModel = renderModel.endsWith(
    TEXT_TO_IMAGE_RENDER_MODEL_SUFFIX
  )
    ? renderModel.slice(0, -TEXT_TO_IMAGE_RENDER_MODEL_SUFFIX.length)
    : renderModel;
  return resolveLegacyImageModel(editRenderModel);
};

const findAspectRatioMatchingOutputSize = (
  width: unknown,
  height: unknown
): ImageProjectAspectRatio | undefined => {
  if (typeof width !== "number" || typeof height !== "number" || !height) {
    return undefined;
  }
  const outputShape = width / height;
  return SCRIPT_PROJECT_ASPECT_RATIOS.find(
    (ratio) =>
      Math.abs(ratio.widthUnits / ratio.heightUnits - outputShape) <
      ASPECT_RATIO_MATCH_TOLERANCE
  )?.id;
};

const resolveAspectRatioOfRender = (
  renderSettings: Record<string, unknown>,
  settingsTab: ImageProjectSettingsTab
): ImageProjectAspectRatio => {
  const recordedAspectRatio = renderSettings.image_project_aspect_ratio;
  if (isAspectRatioOfferedOnSettingsTab(recordedAspectRatio, settingsTab)) {
    return recordedAspectRatio;
  }
  const aspectRatioDefaultOfSettingsTab =
    settingsTab === "edit"
      ? IMAGE_TO_EDIT_ASPECT_RATIO
      : DEFAULT_IMAGE_PROJECT_ASPECT_RATIO;
  return (
    findAspectRatioMatchingOutputSize(
      renderSettings.width,
      renderSettings.height
    ) ?? aspectRatioDefaultOfSettingsTab
  );
};

const collectStringAssetIds = (values: unknown[]): string[] =>
  values.filter(
    (assetId): assetId is string =>
      typeof assetId === "string" && assetId.length > 0
  );

const parseFormValuesForSettingsTab = (
  renderSettings: Record<string, unknown>,
  model: Img2ImgType["model"],
  settingsTab: ImageProjectSettingsTab
): Img2ImgType | undefined => {
  const inputImageAssetId = renderSettings.input_image_id;
  const additionalReferenceAssetIds = Array.isArray(
    renderSettings.reference_images
  )
    ? collectStringAssetIds(renderSettings.reference_images)
    : [];
  const isInputImageTheImageToEdit = settingsTab === "edit";
  const imageToEditAssetId = isInputImageTheImageToEdit
    ? collectStringAssetIds([inputImageAssetId])[0]
    : undefined;
  const referenceAssetIds = isInputImageTheImageToEdit
    ? additionalReferenceAssetIds
    : collectStringAssetIds([
        inputImageAssetId,
        ...additionalReferenceAssetIds
      ]);

  try {
    return parseSettingsToImg2ImgForm(
      {
        ...renderSettings,
        render_model: model,
        reference_images: referenceAssetIds
      },
      { uploadedImageId: imageToEditAssetId }
    );
  } catch (err) {
    if (err instanceof ZodError) return undefined;
    throw err;
  }
};

const buildReuseSettingsForSettingsTab = (
  renderSettings: Record<string, unknown>,
  model: Img2ImgType["model"],
  settingsTab: ImageProjectSettingsTab,
  localModel?: LocalSheetRenderModel
): ImageProjectReuseSettings | undefined => {
  const formValues = parseFormValuesForSettingsTab(
    renderSettings,
    model,
    settingsTab
  );
  if (!formValues) return undefined;
  return {
    formValues,
    localModel,
    settingsTab,
    aspectRatio: resolveAspectRatioOfRender(renderSettings, settingsTab)
  };
};

export const buildImageProjectReuseSettings = (
  renderSettings: Record<string, unknown>,
  sourceAssetId?: string
): ImageProjectReuseSettings | undefined => {
  const renderModel = resolveEditModelOfRender(renderSettings.render_model);
  const localModel = isLocalSheetRenderModel(renderModel)
    ? renderModel
    : undefined;
  // The form stores the prompt and images. The editor selects the local model separately.
  const model = localModel ? "seedream_5_pro" : renderModel;
  if (!model || !isImg2ImgModel(model)) return undefined;

  const settings = localModel
    ? {
        ...renderSettings,
        input_image_id: renderSettings.input_image_id ?? sourceAssetId
      }
    : renderSettings;
  const recordedSettingsTab = renderSettings.image_project_settings_tab;
  if (isImageProjectSettingsTab(recordedSettingsTab)) {
    return buildReuseSettingsForSettingsTab(
      settings,
      model,
      recordedSettingsTab,
      localModel
    );
  }

  return (
    buildReuseSettingsForSettingsTab(settings, model, "create", localModel) ??
    buildReuseSettingsForSettingsTab(settings, model, "edit", localModel)
  );
};
