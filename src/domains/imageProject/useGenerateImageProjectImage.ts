import { useProject } from "@domains/project/useProject";
import { LocalSheetRenderModel } from "@domains/scriptProject/constants";
import { postTimeline } from "@domains/shot/postTimeline";
import { Img2ImgType } from "@home/components/Navbar/Img2ImgModalV2/schemas";
import { RenderMode } from "@hooks/types";
import { useToast } from "@store/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { queryKeys } from "@/queryKeys";

import {
  IMAGE_TO_EDIT_ASPECT_RATIO,
  ImageProjectAspectRatio,
  ImageProjectSettingsTab
} from "./constants";
import { useSubmitImageProjectRender } from "./data/useSubmitImageProjectRender";
import { useImageProjectImageToEditSize } from "./useImageProjectImageToEditSize";
import { buildImageProjectOutputSize } from "./utils/buildImageProjectOutputSize";
import { buildImageProjectRenderPayload } from "./utils/buildImageProjectRenderPayload";
import { collectImageProjectInputImageIds } from "./utils/collectImageProjectInputImageIds";
import { estimateImageProjectRenderCredits } from "./utils/estimateImageProjectRenderCredits";
import { resolveTextToImageRender } from "./utils/resolveTextToImageRender";

const IMAGE_PROJECT_CONTAINER_TIMELINE_NAME = "Image results";

export const useGenerateImageProjectImage = (
  projectId: string | undefined,
  formValues: Img2ImgType,
  settingsTab: ImageProjectSettingsTab,
  aspectRatio: ImageProjectAspectRatio,
  localModel?: LocalSheetRenderModel
) => {
  const { data: containerTimelineId, isSuccess: isProjectLoaded } = useProject(
    projectId,
    (project) => project.timelines?.[0]?.id
  );
  const { mutateAsync: submitImageProjectRender } =
    useSubmitImageProjectRender(projectId);
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const isGenerationInFlight = useRef(false);
  const containerTimelineIdCreatedHere = useRef<string | undefined>(undefined);
  const {
    imageToEditSize,
    isImageToEditSizeLoading,
    isImageToEditSizeUnreadable
  } = useImageProjectImageToEditSize({
    imageToEditAssetId: formValues.uploadedImageId,
    isImageToEditSizeNeeded: aspectRatio === IMAGE_TO_EDIT_ASPECT_RATIO
  });
  const outputSize = buildImageProjectOutputSize({
    aspectRatio,
    imageToEditSize
  });

  const resolveContainerTimelineId = async (): Promise<string | undefined> => {
    const existingContainerTimelineId =
      containerTimelineId ?? containerTimelineIdCreatedHere.current;
    if (existingContainerTimelineId) return existingContainerTimelineId;
    if (!projectId) return undefined;
    try {
      const createdTimeline = await postTimeline(
        projectId,
        IMAGE_PROJECT_CONTAINER_TIMELINE_NAME
      );
      containerTimelineIdCreatedHere.current = createdTimeline.id;
      void queryClient.invalidateQueries({
        queryKey: queryKeys.project.byId(projectId)
      });
      return createdTimeline.id;
    } catch (err) {
      showToast({ message: t("image_project.generate_failed.label") });
      throw err;
    }
  };

  const submitRenderInContainerTimeline = async () => {
    const timelineId = await resolveContainerTimelineId();
    if (!timelineId) return;
    if (localModel) {
      const [source, ...references] =
        collectImageProjectInputImageIds(formValues);
      await submitImageProjectRender({
        timeline_id: timelineId,
        img_file_type: "png",
        render_model: localModel,
        render_mode: RenderMode.CREDITS,
        source_asset: source,
        settings: {
          prompt: formValues.prompt.trim(),
          width: outputSize[0],
          height: outputSize[1],
          input_image_id: source,
          reference_images: references,
          image_project_aspect_ratio: aspectRatio,
          image_project_settings_tab: settingsTab
        }
      });
      return;
    }
    const renderPayload = buildImageProjectRenderPayload({
      timelineId,
      formValues,
      outputSize,
      settingsTab,
      aspectRatio
    });
    if (!renderPayload) return;
    await submitImageProjectRender(renderPayload);
  };

  const generateImage = async () => {
    if (isGenerationInFlight.current) return;
    isGenerationInFlight.current = true;
    setIsGeneratingImage(true);
    try {
      await submitRenderInContainerTimeline();
    } finally {
      isGenerationInFlight.current = false;
      setIsGeneratingImage(false);
    }
  };

  const hasInputImages =
    collectImageProjectInputImageIds(formValues).length > 0;
  const selectedModelRendersFromPromptAlone = Boolean(
    resolveTextToImageRender(formValues, outputSize)
  );

  return {
    generateImage,
    isGeneratingImage,
    isProjectLoading: !isProjectLoaded,
    isOutputSizeLoading: isImageToEditSizeLoading,
    isImageToEditSizeUnreadable,
    selectedModelNeedsInputImage:
      !localModel && !hasInputImages && !selectedModelRendersFromPromptAlone,
    estimatedRenderCredits: localModel
      ? undefined
      : estimateImageProjectRenderCredits(formValues, outputSize)
  };
};
