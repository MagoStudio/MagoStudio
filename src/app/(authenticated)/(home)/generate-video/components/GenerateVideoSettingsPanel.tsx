import { Text } from "@components/Text";
import { useIsReferenceImageUploading } from "@context/IsReferenceImageUploading";
import { useImageAssets } from "@domains/asset/useImageAssets";
import { useProject } from "@domains/project/useProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useDraftRenderOptions } from "@domains/renders/useDraftRenderOptions";
import { isFirstLastFrameVideoEngine } from "@domains/renders/utils/isFirstLastFrameVideoEngine";
import { isSourceImage } from "@domains/renders/utils/isSourceImage";
import { HAPPY_WAN_SHOT_RENDER_ENGINE } from "@domains/scriptProject/constants";
import { useIsRunmuxSafeModeOptOutAvailableForUser } from "@domains/scriptProject/useIsRunmuxSafeModeOptOutAvailableForUser";
import { HappyWanQualitySwitcher } from "@home/components/renderSettingsComponents/HappyWanQualitySwitcher";
import { MultiImageUploader } from "@home/components/renderSettingsComponents/MultiImageUploader";
import { OnOffSwitcherInput } from "@home/components/renderSettingsComponents/OnOffSwitcherInput";
import { SafetyLockedOnSwitcher } from "@home/components/renderSettingsComponents/SafetyLockedOnSwitcher";
import { SelectInput } from "@home/components/renderSettingsComponents/SelectInput";
import { appendImageTagsToPrompt } from "@models/video/appendImageTagsToPrompt";
import { FIRST_LAST_FRAME_SOURCE_ROLES } from "@models/video/buildRunmuxSeedance2_5TextToVideoModel";
import { IMAGE_UPLOADER_LIMITS_CONFIG } from "@models/video/imageUploaderLimitsConfig";
import { referenceFrameAssetIdsFromSources } from "@models/video/referenceFrameAssetIdsFromSources";
import { VideoEngine } from "@models/video/types";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useAtomValue } from "jotai";
import { useTranslation } from "react-i18next";

import { videoRenderTarget } from "@/platform/renderTarget";

import {
  GENERATE_VIDEO_ASPECT_RATIO_IDS,
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL
} from "../constants";
import { useGenerateVideo } from "../hooks/useGenerateVideo";
import { useGenerateVideoFormValues } from "../hooks/useGenerateVideoFormValues";
import { useGenerateVideoReferenceAudio } from "../hooks/useGenerateVideoReferenceAudio";
import { assetIdsOfSourceType } from "../utils/assetIdsOfSourceType";
import { estimateGenerateVideoCredits } from "../utils/estimateGenerateVideoCredits";
import { findGenerateVideoMaxReferenceImageCountForModel } from "../utils/findGenerateVideoMaxReferenceImageCountForModel";
import { findReferenceImageTagErrorInPrompt } from "../utils/findReferenceImageTagErrorInPrompt";
import {
  GENERATE_VIDEO_FORM_DEFAULT_VALUES,
  generateVideoFormSchema
} from "../utils/generateVideoFormSchema";
import { isDraftModeAvailableForGenerateVideoModel } from "../utils/isDraftModeAvailableForGenerateVideoModel";
import { isRunmuxSeedanceGenerateVideoModel } from "../utils/isRunmuxSeedanceGenerateVideoModel";
import { resolveGenerateVideoDurationSecondsForModel } from "../utils/resolveGenerateVideoDurationSecondsForModel";
import {
  listGenerateVideoResolutions,
  resolveGenerateVideoResolutionForModel
} from "../utils/resolveGenerateVideoResolutionForModel";
import { isFirstFrameMissing } from "../utils/selectGenerateVideoSourcesForModel";

import { GenerateVideoDurationInput } from "./GenerateVideoDurationInput";
import { GenerateVideoGenerateBar } from "./GenerateVideoGenerateBar";
import { GenerateVideoModelDropdown } from "./GenerateVideoModelDropdown";
import { GenerateVideoPromptWithAdaptButton } from "./GenerateVideoPromptWithAdaptButton";
import { ReferenceAudioClipList } from "./ReferenceAudioClipList";

export const GenerateVideoSettingsPanel: React.FC = () => {
  const { t } = useTranslation();
  const {
    generateVideoFormValues,
    canCreateDraft,
    defaultPrompt,
    updateGenerateVideoFormValues
  } = useGenerateVideoFormValues();
  const { generateVideo, isGeneratingVideo, isGenerateVideoReady } =
    useGenerateVideo();
  const { data: projectOrigin } = useProject(
    useSelectedProjectId(),
    (project) => project.origin
  );
  const isRunmuxSafeModeOptOutAvailableForUser =
    useIsRunmuxSafeModeOptOutAvailableForUser();
  const { isReferenceImageUploading } = useIsReferenceImageUploading();
  const { sourcesAtom } = useRenderSettingsAtoms();
  const storedSources = useAtomValue(sourcesAtom);
  const referenceImageAssetIds = referenceFrameAssetIdsFromSources(
    storedSources.filter(isSourceImage)
  );
  const frameAssetIds = FIRST_LAST_FRAME_SOURCE_ROLES.flatMap((role) =>
    assetIdsOfSourceType(storedSources, role)
  );
  const {
    model,
    prompt,
    resolution,
    durationSeconds,
    aspectRatio,
    isSafetyOn,
    isDraftModeOn,
    isHappyWanPrimeSelected
  } = generateVideoFormValues;
  const {
    referenceAudioLimits,
    clips: referenceAudioClips,
    clipIntakeErrorMessages,
    uploadAudioFiles,
    removeClip: removeReferenceAudioClip,
    referenceAudioTagError,
    readyReferenceAudioSeconds,
    isGenerateBlockedByReferenceAudio
  } = useGenerateVideoReferenceAudio({
    model,
    prompt,
    updateGenerateVideoFormValues
  });
  const { data: draftRenderOptions } = useDraftRenderOptions();
  const isDraftModeAvailableForSelectedModel =
    canCreateDraft &&
    isDraftModeAvailableForGenerateVideoModel(model, draftRenderOptions);
  const isDraftRenderRequested =
    isDraftModeOn && isDraftModeAvailableForSelectedModel;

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
      }),
      isDraftModeOn:
        isDraftModeOn &&
        isDraftModeAvailableForGenerateVideoModel(
          parsedModel.data,
          draftRenderOptions
        )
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
  const isHappyWanModelSelected = model === HAPPY_WAN_SHOT_RENDER_ENGINE;
  const isSafetyShownForModel = isRunmuxSeedanceGenerateVideoModel(model);
  const maxReferenceImageCount =
    findGenerateVideoMaxReferenceImageCountForModel(model);
  const isFirstLastFrame = isFirstLastFrameVideoEngine(model);
  const { data: referenceImages } = useImageAssets({
    assetIds: isMinimax ? referenceImageAssetIds : []
  });
  const estimatedCredits = estimateGenerateVideoCredits(
    {
      model,
      resolution,
      durationSeconds,
      isDraftModeOn,
      isHappyWanPrimeSelected
    },
    referenceImageAssetIds.map(
      (id) =>
        referenceImages.find((image) => image.asset.id === id)?.asset.data
          .size ?? null
    ),
    draftRenderOptions,
    readyReferenceAudioSeconds
  );
  const isPromptEmpty = prompt.trim().length === 0;
  const isMinimaxMissingReferenceImages =
    isMinimax && referenceImageAssetIds.length === 0;
  const promptProps = isFirstLastFrame
    ? {
        engine: VideoEngine.seedance_2_i2v,
        referenceImageAssetIds: frameAssetIds,
        shouldStripReferenceTags: true,
        tooltip: t("generate_video_page.prompt.first_last_frame.tooltip"),
        placeholder: "generate_video_page.prompt.first_last_frame.placeholder"
      }
    : {
        engine: GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[model].name,
        referenceImageAssetIds,
        shouldStripReferenceTags: false,
        tooltip: "",
        placeholder: "generate_video_page.prompt.placeholder"
      };
  const referenceImageTagErrorInPrompt = isFirstLastFrame
    ? undefined
    : findReferenceImageTagErrorInPrompt({
        prompt,
        referenceImageAssetIds,
        maxReferenceImageCount
      });
  const excessReferenceImageCount =
    referenceImageAssetIds.length - maxReferenceImageCount;
  const hasMoreReferenceImagesThanModelAccepts = excessReferenceImageCount > 0;
  const referenceImageError = isFirstFrameMissing(storedSources, model)
    ? t("generate_video_page.frames.first_frame.required")
    : !isFirstLastFrame && hasMoreReferenceImagesThanModelAccepts
      ? t("generate_video_page.reference_images.too_many_images", {
          maxReferenceImageCount,
          excessReferenceImageCount
        })
      : isMinimaxMissingReferenceImages
        ? t("generate_video_page.reference_images.minimax_required")
        : referenceImageTagErrorInPrompt &&
          t(
            referenceImageTagErrorInPrompt.translationKey,
            referenceImageTagErrorInPrompt.translationValues
          );

  const referenceUploadLabel = referenceAudioLimits
    ? t("generate_video_page.reference_audio.reference_label", {
        maxReferenceImageCount,
        maxReferenceAudioClipCount:
          referenceAudioLimits.maxReferenceAudioClipCount
      })
    : t("generate_video_page.reference_images.label", {
        maxReferenceImageCount
      });
  const referenceUploadTooltip = referenceAudioLimits
    ? t("generate_video_page.reference_audio.reference_tooltip")
    : t("generate_video_page.reference_images.tooltip");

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
            engine={promptProps.engine}
            durationSeconds={durationSeconds > 0 ? durationSeconds : undefined}
            aspect={aspectRatio}
            referenceImageAssetIds={promptProps.referenceImageAssetIds}
            cloudAudioAssetIds={
              isFirstLastFrame
                ? []
                : referenceAudioClips.map((clip) => clip.assetId)
            }
            shouldStripReferenceTags={promptProps.shouldStripReferenceTags}
            name="prompt"
            label={t("generate_video_page.prompt.label")}
            ariaLabel={t("generate_video_page.prompt.label")}
            labelCaption=""
            tooltip={promptProps.tooltip}
            value={prompt}
            defaultValue={defaultPrompt}
            setValue={(nextPrompt) =>
              updateGenerateVideoFormValues({ prompt: nextPrompt ?? "" })
            }
            specificConfig={{
              hideAutoPrompt: true,
              doubleHeight: true,
              placeholder: promptProps.placeholder
            }}
          />
          {referenceImageError && (
            <Text variant="sm" color="glyph-error">
              {referenceImageError}
            </Text>
          )}
          {referenceAudioTagError && (
            <Text variant="sm" color="glyph-error">
              {referenceAudioTagError}
            </Text>
          )}
          {isFirstLastFrame ? (
            <div className="grid grid-cols-2 items-start gap-2">
              {FIRST_LAST_FRAME_SOURCE_ROLES.map((role) => (
                <MultiImageUploader
                  key={role}
                  name={role}
                  label={t(`generate_video_page.frames.${role}.label`)}
                  ariaLabel={t(`generate_video_page.frames.${role}.label`)}
                  labelCaption=""
                  tooltip={t(`generate_video_page.frames.${role}.tooltip`)}
                  value={assetIdsOfSourceType(storedSources, role)}
                  defaultValue={[]}
                  setValue={() => undefined}
                  isDisabled={
                    !isGenerateVideoReady || isReferenceImageUploading
                  }
                  specificConfig={{
                    sourceRoles: [role],
                    ...IMAGE_UPLOADER_LIMITS_CONFIG,
                    maxImageSlots: 1,
                    slotColumnCount: 1
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <MultiImageUploader
                key="image_ids"
                name="image_ids"
                label={referenceUploadLabel}
                ariaLabel={referenceUploadLabel}
                labelCaption=""
                tooltip={referenceUploadTooltip}
                onAudioFilesPicked={
                  uploadAudioFiles &&
                  ((audioFiles) => void uploadAudioFiles(audioFiles))
                }
                value={referenceImageAssetIds}
                defaultValue={[]}
                setValue={() => undefined}
                isDisabled={!isGenerateVideoReady || isReferenceImageUploading}
                onValueChange={tagNewReferenceImagesInPrompt}
                specificConfig={{
                  sourceRoles: ["reference_frame"],
                  ...IMAGE_UPLOADER_LIMITS_CONFIG,
                  maxImageSlots: maxReferenceImageCount
                }}
              />
              {referenceAudioLimits && (
                <ReferenceAudioClipList
                  clips={referenceAudioClips}
                  limits={referenceAudioLimits}
                  clipIntakeErrorMessages={clipIntakeErrorMessages}
                  isDisabled={!isGenerateVideoReady}
                  onRemoveClip={removeReferenceAudioClip}
                />
              )}
            </div>
          )}
          <div className="flex flex-col gap-2">
            <SelectInput
              key="resolution"
              name="resolution"
              label={t("generate_video_page.resolution.label")}
              ariaLabel={t("generate_video_page.resolution.label")}
              labelCaption=""
              tooltip=""
              value={
                isDraftRenderRequested && draftRenderOptions
                  ? draftRenderOptions.draft_resolution
                  : resolution
              }
              defaultValue={GENERATE_VIDEO_FORM_DEFAULT_VALUES.resolution}
              setValue={selectResolution}
              options={resolutionOptions}
              isDisabled={isDraftRenderRequested}
            />
            {(isDraftModeAvailableForSelectedModel || isDraftModeOn) && (
              <OnOffSwitcherInput
                key="isDraftModeOn"
                name="isDraftModeOn"
                label={t("generate_video_page.draft.label")}
                ariaLabel={t("generate_video_page.draft.label")}
                labelCaption=""
                tooltip={t("generate_video_page.draft.tooltip")}
                value={isDraftModeOn}
                defaultValue={GENERATE_VIDEO_FORM_DEFAULT_VALUES.isDraftModeOn}
                setValue={(nextIsDraftModeOn) =>
                  updateGenerateVideoFormValues({
                    isDraftModeOn: nextIsDraftModeOn ?? false
                  })
                }
              />
            )}
            {isDraftModeOn && !isDraftModeAvailableForSelectedModel && (
              <Text variant="sm" color="glyph-secondary">
                {t("generate_video_page.draft.unavailable")}
              </Text>
            )}
            <GenerateVideoDurationInput
              model={model}
              durationSeconds={durationSeconds}
              onDurationSecondsChange={(nextDurationSeconds) =>
                updateGenerateVideoFormValues({
                  durationSeconds: nextDurationSeconds
                })
              }
            />
            {!isFirstLastFrame && (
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
            )}
            {isHappyWanModelSelected && (
              <HappyWanQualitySwitcher
                key="isHappyWanPrimeSelected"
                name="isHappyWanPrimeSelected"
                label={t("script_project.happy_wan_quality_input.label")}
                ariaLabel={t("script_project.happy_wan_quality_input.label")}
                labelCaption=""
                tooltip=""
                value={isHappyWanPrimeSelected}
                defaultValue={
                  GENERATE_VIDEO_FORM_DEFAULT_VALUES.isHappyWanPrimeSelected
                }
                setValue={(nextIsHappyWanPrimeSelected) =>
                  updateGenerateVideoFormValues({
                    isHappyWanPrimeSelected:
                      nextIsHappyWanPrimeSelected ?? false
                  })
                }
              />
            )}
            {isSafetyShownForModel &&
              isRunmuxSafeModeOptOutAvailableForUser && (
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
            {isSafetyShownForModel &&
              !isRunmuxSafeModeOptOutAvailableForUser && (
                <SafetyLockedOnSwitcher />
              )}
          </div>
        </div>
      </div>
      <GenerateVideoGenerateBar
        isRenderedInMagoCloud={
          projectOrigin === "cloud" || videoRenderTarget(model) === "cloud"
        }
        estimatedCredits={estimatedCredits}
        isGenerateBlocked={
          (isDraftModeOn && !isDraftModeAvailableForSelectedModel) ||
          isReferenceImageUploading ||
          isPromptEmpty ||
          !!referenceImageError ||
          isGenerateBlockedByReferenceAudio ||
          !isGenerateVideoReady
        }
        isGeneratingVideo={isGeneratingVideo}
        onGenerate={() => {
          void generateVideo(generateVideoFormValues);
        }}
      />
    </div>
  );
};
