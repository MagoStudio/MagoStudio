import { fetchProject } from "@domains/project/fetchProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useAddRender } from "@domains/renders/useAddRender";
import { useHandleRenderSubmitError } from "@domains/renders/useHandleRenderSubmitError";
import { deriveFrameRangeFromDuration } from "@domains/renders/utils/deriveFrameRangeFromDuration";
import { extractRenderErrorMessage } from "@domains/renders/utils/extractRenderErrorMessage";
import { useIsRunmuxSafeModeOptOutAvailableForUser } from "@domains/scriptProject/useIsRunmuxSafeModeOptOutAvailableForUser";
import { useAddRenderTrackToShot } from "@domains/track/useAddRenderTrackToShot";
import { useDeleteTrack } from "@domains/track/useDeleteTrack";
import { RenderMode } from "@hooks/types";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useToast } from "@store/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { HttpStatusCode, isAxiosError } from "axios";
import { useAtomValue } from "jotai";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { isLocalApp } from "@/platform/localDesktop";
import { videoRenderTarget } from "@/platform/renderTarget";
import { queryKeys } from "@/queryKeys";

import {
  GENERATE_VIDEO_FPS,
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL
} from "../constants";
import { buildGenerateVideoProjectHref } from "../utils/buildGenerateVideoProjectHref";
import { buildGenerateVideoRenderSettings } from "../utils/buildGenerateVideoRenderSettings";
import { GenerateVideoFormValues } from "../utils/generateVideoFormSchema";

import { useAvailableGenerateVideoModels } from "./useAvailableGenerateVideoModels";
import { useGenerateVideoShotId } from "./useGenerateVideoShotId";

export const useGenerateVideo = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const textToVideoProjectId = useSelectedProjectId();
  const shotId = useGenerateVideoShotId();
  const availableModels = useAvailableGenerateVideoModels();
  const { sourcesAtom } = useRenderSettingsAtoms();
  const referenceImageSources = useAtomValue(sourcesAtom);
  const isRunmuxSafeModeOptOutAvailableForUser =
    useIsRunmuxSafeModeOptOutAvailableForUser();
  const { addRenderTrackToShot } =
    useAddRenderTrackToShot(textToVideoProjectId);
  const { mutateAsync: deleteTrack } = useDeleteTrack();
  const { mutateAsync: addRender } = useAddRender();
  const handleRenderSubmitError = useHandleRenderSubmitError();
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);

  const isGenerateVideoReady = !!textToVideoProjectId && !!shotId;

  const generateVideo = async (
    generateVideoFormValues: GenerateVideoFormValues
  ) => {
    if (!textToVideoProjectId || !shotId) return;
    if (!availableModels.includes(generateVideoFormValues.model)) {
      showToast({ message: t("generate_video_page.model_unavailable") });
      return;
    }

    const submittedFrom = window.location.href;
    setIsGeneratingVideo(true);
    try {
      const videoModel =
        GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[generateVideoFormValues.model];
      const frameRange = deriveFrameRangeFromDuration(
        generateVideoFormValues.durationSeconds,
        GENERATE_VIDEO_FPS
      );
      const renderSettings = buildGenerateVideoRenderSettings(
        generateVideoFormValues,
        { isRunmuxSafeModeOptOutAvailableForUser }
      );
      const newRenderTrack = await addRenderTrackToShot({
        shotId,
        trackName: videoModel.displayName
      });
      try {
        await addRender({
          parentLayerId: newRenderTrack.id,
          frameRange,
          renderSettings,
          sources: referenceImageSources,
          inputTrackId: "",
          textToVideoProjectId,
          renderEngine: "magov2",
          renderMode: RenderMode.CREDITS,
          model: videoModel,
          fps: GENERATE_VIDEO_FPS
        });
      } catch (error) {
        const status = isAxiosError(error) ? error.response?.status : undefined;
        try {
          let shouldDeleteTrack =
            status !== undefined &&
            status >= HttpStatusCode.BadRequest &&
            status < HttpStatusCode.InternalServerError &&
            status !== HttpStatusCode.RequestTimeout &&
            status !== HttpStatusCode.Conflict;
          if (isLocalApp && videoRenderTarget(videoModel.name) === "local") {
            // The IPC submit may have committed the clip before the caller failed to reload it.
            const project = await fetchProject(textToVideoProjectId);
            const track = project?.timelines
              ?.find((shot) => shot.id === shotId)
              ?.layers?.find((layer) => layer.id === newRenderTrack.id);
            shouldDeleteTrack = track?.clips.length === 0;
          }
          if (shouldDeleteTrack)
            await deleteTrack({
              trackId: newRenderTrack.id,
              shotId,
              projectId: textToVideoProjectId
            });
        } catch (cleanupError) {
          console.error(
            "Failed to remove rejected render track:",
            cleanupError
          );
        }
        throw error;
      }
      if (window.location.href === submittedFrom) {
        router.replace(
          buildGenerateVideoProjectHref({
            projectId: textToVideoProjectId,
            shotId,
            selectedTakeId: newRenderTrack.id
          })
        );
      }

      void queryClient.invalidateQueries({ queryKey: queryKeys.queue.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.balance.all });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.project.byId(textToVideoProjectId)
      });
    } catch (error) {
      console.error("Generate video failed:", error);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.project.byId(textToVideoProjectId)
      });
      if (handleRenderSubmitError(error)) return;
      showToast({
        message:
          extractRenderErrorMessage(error) ??
          t("notifications.render_generation_failed.description")
      });
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  return { generateVideo, isGeneratingVideo, isGenerateVideoReady };
};
