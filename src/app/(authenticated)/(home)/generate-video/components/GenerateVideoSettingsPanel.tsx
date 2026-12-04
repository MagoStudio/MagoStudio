import { Slider } from "@components/Slider";
import { Text } from "@components/Text";
import { useIsReferenceImageUploading } from "@context/IsReferenceImageUploading";
import { useImageAssets } from "@domains/asset/useImageAssets";
import { useIsRunmuxSafeModeOptOutAvailableForUser } from "@domains/scriptProject/useIsRunmuxSafeModeOptOutAvailableForUser";
import { MultiImageUploader } from "@home/components/renderSettingsComponents/MultiImageUploader";
import { OnOffSwitcherInput } from "@home/components/renderSettingsComponents/OnOffSwitcherInput";
import { SafetyLockedOnSwitcher } from "@home/components/renderSettingsComponents/SafetyLockedOnSwitcher";
import { SelectInput } from "@home/components/renderSettingsComponents/SelectInput";
import { appendImageTagsToPrompt } from "@models/video/appendImageTagsToPrompt";
import { RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES } from "@models/video/buildRunmuxSeedance2_5TextToVideoModel";
import { referenceFrameAssetIdsFromSources } from "@models/video/referenceFrameAssetIdsFromSources";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { IMAGE_UPLOAD_LIMITS } from "@utils/image/imageUploadLimits";
import { useAtomValue } from "jotai";
import { useTranslation } from "react-i18next";

import {
  GENERATE_VIDEO_ASPECT_RATIO_IDS,
  GENERATE_VIDEO_MIN_SECONDS,
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL
} from "../constants";
import { useGenerateVideo } from "../hooks/useGenerateVideo";
import { useGenerateVideoFormValues } from "../hooks/useGenerateVideoFormValues";
import { estimateGenerateVideoCredits } from "../utils/estimateGenerateVideoCredits";
import { findGenerateVideoMaxSecondsForModel } from "../utils/findGenerateVideoMaxSecondsForModel";
import { findReferenceImageTagErrorInPrompt } from "../utils/findReferenceImageTagErrorInPrompt";
import {
  GENERATE_VIDEO_FORM_DEFAULT_VALUES,
  generateVideoFormSchema
} from "../utils/generateVideoFormSchema";
import { resolveGenerateVideoDurationSecondsForModel } from "../utils/resolveGenerateVideoDurationSecondsForModel";
import {
  listGenerateVideoResolutions,
  resolveGenerateVideoResolutionForModel
} from "../utils/resolveGenerateVideoResolutionForModel";

import { GenerateVideoGenerateBar } from "./GenerateVideoGenerateBar";
import { GenerateVideoModelDropdown } from "./GenerateVideoModelDropdown";
import { GenerateVideoPromptWithAdaptButton } from "./GenerateVideoPromptWithAdaptButton";
export const GenerateVideoSettingsPanel: React.FC = () => {
  const { t } = useTranslation();
  const {
    generateVideoFormValues,
    defaultPrompt,
    updateGenerateVideoFormValues
  } = useGenerateVideoFormValues();
  const { generateVideo, isGeneratingVideo, isGenerateVideoReady } =
    useGenerateVideo();
  const isRunmuxSafeModeOptOutAvailableForUser =
    useIsRunmuxSafeModeOptOutAvailableForUser();
  const { isReferenceImageUploading } = useIsReferenceImageUploading();
  const { sourcesAtom } = useRenderSettingsAtoms();
  const referenceImageAssetIds = referenceFrameAssetIdsFromSources(
    useAtomValue(sourcesAtom)
  );
  const {
    model,
    prompt,
    resolution,
    durationSeconds,
    aspectRatio,
    isSafetyOn
  } = generateVideoFormValues;

  const selectModel = (nextModelValue: string | undefined) => {
    const parsedModel =
      generateVideoFormSchema.shape.model.safeParse(nextModelValue);
    if (!parsedModel.success) return;
    updateGenerateVideoFormValues({
      model: parsedModel.data,
      resolution: resolveGenerateVideoResolutionForModel({
        model: parsedModel.data,
        resolution
      }),
      durationSeconds: resolveGenerateVideoDurationSecondsForModel({
        model: parsedModel.data,
        durationSeconds
      })
    });
  };

  const selectResolution = (nextResolutionValue: string | undefined) => {
    const parsedResolution =
      generateVideoFormSchema.shape.resolution.safeParse(nextResolutionValue);
    if (parsedResolution.success) {
      updateGenerateVideoFormValues({ resolution: parsedResolution.data });
    }
  };

  const selectAspectRatio = (nextAspectRatioValue: string | undefined) => {
    const parsedAspectRatio =
      generateVideoFormSchema.shape.aspectRatio.safeParse(nextAspectRatioValue);
    if (parsedAspectRatio.success) {
      updateGenerateVideoFormValues({ aspectRatio: parsedAspectRatio.data });
    }
  };

  const resolutionOptions = listGenerateVideoResolutions(model).map(
    (resolutionId) => ({ value: resolutionId, label: resolutionId })
  );
  const aspectRatioOptions = GENERATE_VIDEO_ASPECT_RATIO_IDS.map(
    (aspectRatioId) => ({ value: aspectRatioId, label: aspectRatioId })
  );

  const isMinimax = model === "minimax_h3_max";
  const { data: referenceImages } = useImageAssets({
    assetIds: isMinimax ? referenceImageAssetIds : []
  });
  const estimatedCredits = estimateGenerateVideoCredits(
    {
      model,
      resolution,
      durationSeconds
    },
    referenceImageAssetIds.map(
      (id) =>
        referenceImages.find((image) => image.asset.id === id)?.asset.data
          .size ?? null
    )
  );
  const isPromptEmpty = prompt.trim().length === 0;
  const isMinimaxMissingReferenceImages =
    isMinimax && referenceImageAssetIds.length === 0;
  const referenceImageTagErrorInPrompt = findReferenceImageTagErrorInPrompt({
    prompt,
    referenceImageAssetIds
  });
  const referenceImageTagError = isMinimaxMissingReferenceImages
    ? t("generate_video_page.reference_images.minimax_required")
    : referenceImageTagErrorInPrompt &&
      t(
        referenceImageTagErrorInPrompt.translationKey,
        referenceImageTagErrorInPrompt.translationValues
      );

  const tagNewReferenceImagesInPrompt = (
    _settingKey: string,
    nextReferenceImageAssetIds: unknown
  ) => {
    if (!Array.isArray(nextReferenceImageAssetIds)) return;
    const imageIds = nextReferenceImageAssetIds.filter(
      (assetId): assetId is string => typeof assetId === "string"
    );
    updateGenerateVideoFormValues((latest) => ({
      prompt: appendImageTagsToPrompt(imageIds, latest.prompt) ?? latest.prompt
    }));
  };

  return (
    <div className="relative grid grid-rows-[1fr_auto] h-full w-full">
      <div className="flex flex-col min-h-0 min-w-0 w-full">
        <div className="flex flex-col gap-2 w-full p-3 border-b border-glyph-invert-main">
          <GenerateVideoModelDropdown
            model={model}
            onModelChange={selectModel}
          />
        </div>
        <div className="scrollbar-custom flex min-h-0 flex-col gap-4 overflow-y-auto pt-2 pr-3 pb-4 pl-3">
          <GenerateVideoPromptWithAdaptButton
            key="prompt"
            engine={GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[model].name}
            referenceImageAssetIds={referenceImageAssetIds}
            name="prompt"
            label={t("generate_video_page.prompt.label")}
            ariaLabel={t("generate_video_page.prompt.label")}
            labelCaption=""
            tooltip=""
            value={prompt}
            defaultValue={defaultPrompt}
            setValue={(nextPrompt) =>
              updateGenerateVideoFormValues({ prompt: nextPrompt ?? "" })
            }
            specificConfig={{
              hideAutoPrompt: true,
              doubleHeight: true,
              placeholder: "generate_video_page.prompt.placeholder"
            }}
          />
          {referenceImageTagError && (
            <Text variant="sm" color="glyph-error">
              {referenceImageTagError}
            </Text>
          )}
          <MultiImageUploader
            key="image_ids"
            name="image_ids"
            label={t("generate_video_page.reference_images.label", {
              maxReferenceImageCount: RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES
            })}
            ariaLabel={t("generate_video_page.reference_images.label", {
              maxReferenceImageCount: RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES
            })}
            labelCaption=""
            tooltip={t("generate_video_page.reference_images.tooltip")}
            value={referenceImageAssetIds}
            defaultValue={[]}
            setValue={() => undefined}
            isDisabled={!isGenerateVideoReady || isReferenceImageUploading}
            onValueChange={tagNewReferenceImagesInPrompt}
            specificConfig={{
              sourceRoles: ["reference_frame"],
              maxFileSizeBytes: IMAGE_UPLOAD_LIMITS.maxFileSizeBytes,
              minDimension: IMAGE_UPLOAD_LIMITS.minDimension,
              maxDimension: IMAGE_UPLOAD_LIMITS.maxDimension,
              errorKeyTooSmall: "upload_button_image_input_too_small",
              errorKeyTooBig: "upload_button_image_input_too_big",
              maxImageSlots: RUNMUX_TEXT_TO_VIDEO_MAX_REFERENCE_IMAGES
            }}
          />
          <div className="flex flex-col gap-2">
            <SelectInput
              key="resolution"
              name="resolution"
              label={t("generate_video_page.resolution.label")}
              ariaLabel={t("generate_video_page.resolution.label")}
              labelCaption=""
              tooltip=""
              value={resolution}
              defaultValue={GENERATE_VIDEO_FORM_DEFAULT_VALUES.resolution}
              setValue={selectResolution}
              options={resolutionOptions}
            />
            <div className="grid grid-cols-12 items-center gap-4">
              <Text className="col-span-5" variant="sm" color="glyph-tertiary">
                {t("generate_video_page.duration.label")}
              </Text>
              <div className="col-span-7 flex items-center gap-2">
                <Slider
                  ariaLabel={t("generate_video_page.duration.label")}
                  value={durationSeconds}
                  minValue={GENERATE_VIDEO_MIN_SECONDS}
                  maxValue={findGenerateVideoMaxSecondsForModel(model)}
                  step={1}
                  onChange={(seconds) =>
                    updateGenerateVideoFormValues({ durationSeconds: seconds })
                  }
                />
                <span className="shrink-0 text-sm tabular-nums">
                  {t("generate_video_page.duration.option.label", {
                    seconds: durationSeconds
                  })}
                </span>
              </div>
            </div>
            <SelectInput
              key="aspectRatio"
              name="aspectRatio"
              label={t("generate_video_page.aspect_ratio.label")}
              ariaLabel={t("generate_video_page.aspect_ratio.label")}
              labelCaption=""
              tooltip=""
              value={aspectRatio}
              defaultValue={GENERATE_VIDEO_FORM_DEFAULT_VALUES.aspectRatio}
              setValue={selectAspectRatio}
              options={aspectRatioOptions}
            />
            {!isMinimax && isRunmuxSafeModeOptOutAvailableForUser && (
              <OnOffSwitcherInput
                key="isSafetyOn"
                name="isSafetyOn"
                label={t("script_project.runmux_safe_mode_input.label")}
                ariaLabel={t("script_project.runmux_safe_mode_input.label")}
                labelCaption=""
                tooltip=""
                value={isSafetyOn}
                defaultValue={GENERATE_VIDEO_FORM_DEFAULT_VALUES.isSafetyOn}
                setValue={(nextIsSafetyOn) =>
                  updateGenerateVideoFormValues({
                    isSafetyOn: nextIsSafetyOn ?? true
                  })
                }
              />
            )}
            {!isMinimax && !isRunmuxSafeModeOptOutAvailableForUser && (
              <SafetyLockedOnSwitcher />
            )}
          </div>
        </div>
      </div>
      <GenerateVideoGenerateBar
        estimatedCredits={estimatedCredits}
        isGenerateBlocked={
          isReferenceImageUploading ||
          isPromptEmpty ||
          !!referenceImageTagError ||
          !isGenerateVideoReady
        }
        isGeneratingVideo={isGeneratingVideo}
        onGenerate={() => void generateVideo(generateVideoFormValues)}
      />
    </div>
  );
};
