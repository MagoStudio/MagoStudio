import { fetchProject } from "@domains/project/fetchProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useAddRender } from "@domains/renders/useAddRender";
import { useDraftRenderOptions } from "@domains/renders/useDraftRenderOptions";
import { useHandleRenderSubmitError } from "@domains/renders/useHandleRenderSubmitError";
import { deriveFrameRangeFromDuration } from "@domains/renders/utils/deriveFrameRangeFromDuration";
import { extractRenderErrorMessage } from "@domains/renders/utils/extractRenderErrorMessage";
import { useIsRunmuxSafeModeOptOutAvailableForUser } from "@domains/scriptProject/useIsRunmuxSafeModeOptOutAvailableForUser";
import { useSelectedShotId } from "@domains/shot/useSelectedShotId";
import { isCloudProject } from "@domains/shot/utils/isCloudProject";
import { useAddRenderTrackToShot } from "@domains/track/useAddRenderTrackToShot";
import { useDeleteTrack } from "@domains/track/useDeleteTrack";
import { getTrackClip } from "@domains/track/utils/getTrackClip";
import { RenderMode } from "@hooks/types";
import { useIsTeamMember } from "@hooks/userLocalStorage";
import { useUser } from "@platform/identity";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useToast } from "@store/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { HttpStatusCode, isAxiosError } from "axios";
import { useAtomValue } from "jotai";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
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
import { isDraftModeAvailableForGenerateVideoModel } from "../utils/isDraftModeAvailableForGenerateVideoModel";
import { pendingGenerateVideoAttempts } from "../utils/pendingGenerateVideoAttempts";
import {
  isFirstFrameMissing,
  selectGenerateVideoSourcesForModel
} from "../utils/selectGenerateVideoSourcesForModel";

import { useAvailableGenerateVideoModels } from "./useAvailableGenerateVideoModels";
import { useGenerateVideoShotId } from "./useGenerateVideoShotId";

export const useGenerateVideo = () => {
  const isTeamMember = useIsTeamMember();
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const textToVideoProjectId = useSelectedProjectId();
  const shotId = useGenerateVideoShotId();
  const availableModels = useAvailableGenerateVideoModels();
  const { sourcesAtom } = useRenderSettingsAtoms();
  const storedSources = useAtomValue(sourcesAtom);
  const isRunmuxSafeModeOptOutAvailableForUser =
    useIsRunmuxSafeModeOptOutAvailableForUser();
  const { data: draftRenderOptions } = useDraftRenderOptions();
  const { addRenderTrackToShot } =
    useAddRenderTrackToShot(textToVideoProjectId);
  const { mutateAsync: deleteTrack } = useDeleteTrack();
  const { mutateAsync: addRender } = useAddRender();
  const handleRenderSubmitError = useHandleRenderSubmitError();
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);

  const submitting = useRef(false);
  const { user } = useUser();
  const { selectedShotId } = useSelectedShotId();
  const isGenerateVideoReady =
    !!user?.id &&
    !!textToVideoProjectId &&
    !!shotId &&
    selectedShotId === shotId;

  const generateVideo = async (
    generateVideoFormValues: GenerateVideoFormValues
  ) => {
    if (!textToVideoProjectId || !shotId) return;
    if (!availableModels.includes(generateVideoFormValues.model)) {
      showToast({ message: t("generate_video_page.model_unavailable") });
      return;
    }
    if (!isGenerateVideoReady || submitting.current) return;
    if (isFirstFrameMissing(storedSources, generateVideoFormValues.model)) {
      showToast({
        message: t("generate_video_page.frames.first_frame.required")
      });
      return;
    }

    if (
      generateVideoFormValues.isDraftModeOn &&
      (!isTeamMember ||
        !isDraftModeAvailableForGenerateVideoModel(
          generateVideoFormValues.model,
          draftRenderOptions
        ))
    )
      return;

    const submittedFrom = window.location.href;
    submitting.current = true;
    setIsGeneratingVideo(true);
    try {
      if (
        generateVideoFormValues.isDraftModeOn &&
        isLocalApp &&
        !(await isCloudProject(textToVideoProjectId))
      )
        return;
      const videoModel =
        GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[generateVideoFormValues.model];
      const sourcesForModel = selectGenerateVideoSourcesForModel(
        storedSources,
        generateVideoFormValues.model
      );
      const frameRange = deriveFrameRangeFromDuration(
        generateVideoFormValues.durationSeconds,
        GENERATE_VIDEO_FPS
      );
      const renderSettings = buildGenerateVideoRenderSettings(
        generateVideoFormValues,
        { isRunmuxSafeModeOptOutAvailableForUser, draftRenderOptions }
      );
      const attemptKey = JSON.stringify([
        "generate-video-attempt",
        user.id,
        textToVideoProjectId,
        shotId,
        renderSettings,
        sourcesForModel
      ]);
      const findDestination = async (trackId: string) => {
        const project = await fetchProject(textToVideoProjectId);
        const shot = project?.timelines?.find(
          (candidate) => candidate.id === shotId
        );
        if (!shot) throw new Error("Generate Video Shot is unavailable");
        return shot.layers.find(
          (layer) => layer.active && layer.id === trackId
        );
      };
      const pendingId = pendingGenerateVideoAttempts.get(attemptKey);
      const previousTrack = pendingId
        ? await findDestination(pendingId)
        : undefined;
      const previousTrackId = previousTrack?.id;
      const destinationTrackId =
        previousTrackId ??
        (
          await addRenderTrackToShot({
            shotId,
            trackName: videoModel.displayName
          })
        ).id;

      pendingGenerateVideoAttempts.set(attemptKey, destinationTrackId);
      try {
        if (!getTrackClip(previousTrack))
          await addRender({
            parentLayerId: destinationTrackId,
            frameRange,
            renderSettings,
            sources: sourcesForModel,
            inputTrackId: "",
            textToVideoProjectId,
            renderEngine: "magov2",
            renderMode: RenderMode.CREDITS,
            model: videoModel,
            fps: GENERATE_VIDEO_FPS
          });
      } catch (error) {
        const status = isAxiosError(error) ? error.response?.status : undefined;
        if (
          status &&
          status >= HttpStatusCode.BadRequest &&
          status < HttpStatusCode.InternalServerError &&
          status !== HttpStatusCode.RequestTimeout &&
          status !== HttpStatusCode.Conflict
        ) {
          if (!previousTrackId) {
            pendingGenerateVideoAttempts.clear(attemptKey);
            await deleteTrack({
              trackId: destinationTrackId,
              shotId,
              projectId: textToVideoProjectId
            }).catch((cleanupError) =>
              console.error(
                "Failed to remove rejected render track:",
                cleanupError
              )
            );
          }
          throw error;
        }
        const destination = await findDestination(destinationTrackId).catch(
          () => undefined
        );
        if (!getTrackClip(destination)) {
          if (
            destination &&
            !previousTrackId &&
            isLocalApp &&
            videoRenderTarget(videoModel.name) === "local"
          ) {
            pendingGenerateVideoAttempts.clear(attemptKey);
            await deleteTrack({
              trackId: destinationTrackId,
              shotId,
              projectId: textToVideoProjectId
            });
          }
          throw error;
        }
      }
      pendingGenerateVideoAttempts.clear(attemptKey);
      if (window.location.href === submittedFrom) {
        router.replace(
          buildGenerateVideoProjectHref({
            projectId: textToVideoProjectId,
            shotId,
            selectedTakeId: destinationTrackId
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
      submitting.current = false;
      setIsGeneratingVideo(false);
    }
  };

  return { generateVideo, isGeneratingVideo, isGenerateVideoReady };
};
