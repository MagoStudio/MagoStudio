import { CircularProgress } from "@components/CircularProgress";
import { GhostButton } from "@components/GhostButton";
import { ImageThumbnail } from "@components/ImageThumbnail";
import { ProgressBar } from "@components/ProgressBar";
import { Text } from "@components/Text";
import { PERCENTAGE_MULTIPLIER } from "@constants";
import {
  buildImageProjectReuseSettings,
  type ImageProjectReuseSettings
} from "@domains/imageProject/utils/buildImageProjectReuseSettings";
import type { LocalSheetRenderModel } from "@domains/scriptProject/constants";
import { useGetImg2ImgRenderStatus } from "@home/components/Navbar/Img2ImgModalV2/hooks/useGetImg2ImgRenderStatus";
import { Img2ImgType } from "@home/components/Navbar/Img2ImgModalV2/schemas";
import { downloadFile } from "@hooks/files/utils";
import { Clip } from "@schemas/clip";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { isCloudRenderAvailable } from "@/platform/renderTarget";

import { buildImageResultElementId } from "./buildImageResultElementId";
import { useSwitchImageProjectSettingsTab } from "./hooks/useSwitchImageProjectSettingsTab";
import {
  IMAGE_MODELS_BY_SETTINGS_TAB,
  ImageProjectSettingsTab
} from "./imageProjectSettingsTab";
import { ImageResultPrototypeFailedBadge } from "./ImageResultPrototypeFailedBadge";
import { resolveImageRenderModelLabel } from "./resolveImageRenderModelLabel";
import { resolveImageResultState } from "./resolveImageResultState";

const SET_FROM_RESULT_OPTIONS = { shouldValidate: true } as const;

type Props = {
  resultClip: Clip;
  onSelectedSettingsTabChange: (settingsTab: ImageProjectSettingsTab) => void;
  localModels: LocalSheetRenderModel[];
  onReuseSettings: (settings: ImageProjectReuseSettings) => void;
  isAnyImageUploading: boolean;
};

export const ImageResultPrototypeCard: React.FC<Props> = ({
  resultClip,
  onSelectedSettingsTabChange,
  localModels,
  onReuseSettings,
  isAnyImageUploading
}) => {
  const { t } = useTranslation();
  const { setValue, reset } = useFormContext<Img2ImgType>();
  const switchSettingsTab = useSwitchImageProjectSettingsTab(
    onSelectedSettingsTabChange
  );
  const { data: renderStatusResponse, isEnabled } = useGetImg2ImgRenderStatus({
    clipId: resultClip.id,
    cachedClip: resultClip
  });
  const resultImageUrl = renderStatusResponse?.output_url;
  const resultState =
    isEnabled === false
      ? "unavailable"
      : resolveImageResultState(
          renderStatusResponse?.render_status,
          resultImageUrl
        );
  const resultSettings = renderStatusResponse?.data?.settings;
  const resultPrompt =
    typeof resultSettings?.prompt === "string" ? resultSettings.prompt : "";
  const resultModelLabel = resolveImageRenderModelLabel(
    typeof resultSettings?.render_model === "string"
      ? resultSettings.render_model
      : undefined,
    t
  );
  const isResultFinished = resultState === "finished";
  const reuseSettings = resultSettings
    ? buildImageProjectReuseSettings(
        resultSettings,
        renderStatusResponse.data.source_asset
      )
    : undefined;
  const isReusedModelOfferedOnItsSettingsTab = reuseSettings?.localModel
    ? localModels.includes(reuseSettings.localModel)
    : reuseSettings !== undefined &&
      isCloudRenderAvailable() &&
      IMAGE_MODELS_BY_SETTINGS_TAB[reuseSettings.settingsTab].includes(
        reuseSettings.formValues.model
      );

  const canResultSettingsBeAppliedToForm =
    isResultFinished && !isAnyImageUploading;

  const reuseResultSettings = () => {
    if (!reuseSettings) return;
    reset(reuseSettings.formValues);
    onReuseSettings(reuseSettings);
  };
  const resultFileName = `${resultClip.asset.name || resultClip.id}.png`;

  return (
    <div
      className="flex flex-col gap-2"
      id={buildImageResultElementId(resultClip.id)}
    >
      <div className="flex items-center gap-2 overflow-hidden">
        {resultModelLabel && (
          <Text
            component="span"
            variant="sm"
            color="glyph-tertiary"
            className="whitespace-nowrap"
          >
            {resultModelLabel}
          </Text>
        )}
        {resultState === "generating" && (
          <div className="flex items-center gap-2">
            <Text variant="xs" color="glyph-warning" whiteSpace="nowrap">
              {t("status.in_progress.label")}
            </Text>
            <ProgressBar
              color="glyph-warning"
              progress={
                (renderStatusResponse?.progress ?? 0) * PERCENTAGE_MULTIPLIER
              }
            />
          </div>
        )}
        {resultState === "failed" && <ImageResultPrototypeFailedBadge />}
        {resultState === "unavailable" && (
          <Text variant="xs" color="glyph-tertiary">
            {t("status.not_available.label")}
          </Text>
        )}
      </div>

      {isResultFinished && resultImageUrl ? (
        <ImageThumbnail
          src={resultImageUrl}
          name={resultFileName}
          alt={resultPrompt}
          classNames={{
            root: "bg-surface-background",
            controlsContainer: "p-2 !hidden"
          }}
        >
          {(openZoom) => (
            <div
              onClick={openZoom}
              className="w-full h-full aspect-video absolute cursor-pointer"
            />
          )}
        </ImageThumbnail>
      ) : (
        <div className="aspect-[154/84] w-full rounded bg-surface-background flex items-center justify-center">
          {resultState === "generating" && (
            <CircularProgress color="glyph-primary-on-pic" size="sm" />
          )}
        </div>
      )}

      <Text variant="sm" color="glyph-secondary" className="line-clamp-2">
        {resultPrompt}
      </Text>

      <div className="flex items-center gap-1">
        <GhostButton
          isDisabled={!canResultSettingsBeAppliedToForm}
          onPress={() => {
            setValue(
              "uploadedImageId",
              resultClip.asset_id,
              SET_FROM_RESULT_OPTIONS
            );
            switchSettingsTab("edit");
          }}
        >
          {t("image_project.result.edit_this_image.label")}
        </GhostButton>
        <GhostButton
          isDisabled={
            !canResultSettingsBeAppliedToForm ||
            !isReusedModelOfferedOnItsSettingsTab
          }
          onPress={reuseResultSettings}
        >
          {t("image_project.result.reuse_settings.label")}
        </GhostButton>
        <GhostButton
          isDisabled={!isResultFinished || !resultImageUrl}
          onPress={() => {
            if (resultImageUrl) {
              void downloadFile(resultImageUrl, resultFileName);
            }
          }}
        >
          {t("actions.download.label")}
        </GhostButton>
      </div>
    </div>
  );
};
