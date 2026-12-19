import { fetchProject } from "@domains/project/fetchProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { postFinalizeDraft } from "@domains/renders/postFinalizeDraft";
import { useHandleRenderSubmitError } from "@domains/renders/useHandleRenderSubmitError";
import { classifyFinalizeDraftError } from "@domains/renders/utils/classifyFinalizeDraftError";
import { extractRenderErrorMessage } from "@domains/renders/utils/extractRenderErrorMessage";
import { useAddRenderTrackToShot } from "@domains/track/useAddRenderTrackToShot";
import { useDeleteTrack } from "@domains/track/useDeleteTrack";
import { getTrackAsset } from "@domains/track/utils/getTrackAsset";
import { getTrackAssetData } from "@domains/track/utils/getTrackAssetData";
import { getTrackAssetId } from "@domains/track/utils/getTrackAssetId";
import { getTrackClip } from "@domains/track/utils/getTrackClip";
import { getTrackReferenceAudioSources } from "@domains/track/utils/getTrackReferenceAudioSources";
import { getTrackReferenceImageIds } from "@domains/track/utils/getTrackReferenceImageIds";
import { useIsTeamMember } from "@hooks/userLocalStorage";
import { Layer } from "@schemas/layer";
import { useToast } from "@store/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { queryKeys } from "@/queryKeys";

import { buildGenerateVideoProjectHref } from "../utils/buildGenerateVideoProjectHref";

const TERMINAL_FINALIZE_ERROR_TRANSLATION_KEYS = {
  draft_expired: "generate_video_page.finalize_draft.error.expired",
  draft_incompatible_with_safety_setting:
    "generate_video_page.finalize_draft.error.safety_mismatch",
  finalize_unavailable: "generate_video_page.finalize_draft.error.unavailable"
} as const;

export const useFinalizeDraft = ({
  draftTrack,
  onFinalizeSettled
}: {
  draftTrack: Layer;
  onFinalizeSettled: () => void;
}) => {
  const isTeamMember = useIsTeamMember();
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const textToVideoProjectId = useSelectedProjectId();
  const shotId = draftTrack.timeline_id;
  const { addRenderTrackToShot } =
    useAddRenderTrackToShot(textToVideoProjectId);
  const { mutateAsync: deleteTrack } = useDeleteTrack();
  const handleRenderSubmitError = useHandleRenderSubmitError();
  const [isFinalizingDraft, setIsFinalizingDraft] = useState(false);

  const draftAssetId = getTrackAssetId(draftTrack);

  const refreshProject = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.project.byId(textToVideoProjectId)
    });

  const readDestinationTracks = async () => {
    const project = await fetchProject(textToVideoProjectId);
    const shot = project?.timelines?.find(
      (candidate) => candidate.id === shotId
    );
    if (!shot) throw new Error("Draft Shot is unavailable");
    return shot.layers;
  };

  const deleteUnusedDestinationRenderTrack = async (trackId: string) => {
    const tracks = await readDestinationTracks();
    const track = tracks.find((candidate) => candidate.id === trackId);
    if (
      track?.active &&
      track.data.finalizeDraftAssetId === draftAssetId &&
      !getTrackClip(track)
    ) {
      await deleteTrack({ trackId, shotId, projectId: textToVideoProjectId });
    }
  };

  const finalizeDraft = async (finalResolution: string) => {
    if (!isTeamMember || !textToVideoProjectId || !shotId || !draftAssetId)
      return;

    const submittedFrom = window.location.href;
    let destinationRenderTrackId: string | undefined;
    setIsFinalizingDraft(true);
    try {
      const tracks = await readDestinationTracks();
      const latestDraft = tracks.find(
        (track) => getTrackAssetId(track) === draftAssetId
      );
      const finalId = getTrackAssetData(latestDraft)?.final_asset_id;
      const existingFinal = finalId
        ? tracks.find(
            (track) => track.active && getTrackAssetId(track) === finalId
          )
        : undefined;
      if (!existingFinal) {
        const asset = getTrackAsset(latestDraft);
        const expired =
          Date.parse(asset?.data.draft_expires_at ?? "") <= Date.now();
        if (expired || !asset?.can_finalize_draft) {
          showToast({
            message: t(
              expired
                ? TERMINAL_FINALIZE_ERROR_TRANSLATION_KEYS.draft_expired
                : TERMINAL_FINALIZE_ERROR_TRANSLATION_KEYS.finalize_unavailable
            )
          });
          void refreshProject();
          onFinalizeSettled();
          return;
        }
      }
      const destination =
        existingFinal ??
        tracks.find(
          (track) =>
            track.active &&
            track.data.finalizeDraftAssetId === draftAssetId &&
            !getTrackClip(track)
        ) ??
        (await addRenderTrackToShot({
          shotId,
          trackName: t("generate_video_page.finalize_draft.track_name", {
            draftTrackName: draftTrack.name
          }),
          data: {
            finalizeDraftAssetId: draftAssetId,
            draftReferenceImageIds: getTrackReferenceImageIds(draftTrack),
            draftReferenceAudioAssetIds: getTrackReferenceAudioSources(
              draftTrack
            ).map((source) => source.asset_id)
          }
        }));
      destinationRenderTrackId = destination.id;
      if (!existingFinal)
        await postFinalizeDraft({
          draftAssetId,
          destinationRenderTrackId,
          finalResolution
        });
      if (window.location.href === submittedFrom)
        router.replace(
          buildGenerateVideoProjectHref({
            projectId: textToVideoProjectId,
            shotId,
            selectedTakeId: destinationRenderTrackId
          })
        );
      void queryClient.invalidateQueries({ queryKey: queryKeys.queue.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.balance.all });
      void refreshProject();
      onFinalizeSettled();
    } catch (error) {
      console.error("Finalize draft failed:", error);
      const finalizeDraftErrorKind = classifyFinalizeDraftError(error);
      if (finalizeDraftErrorKind !== "retryable") {
        if (destinationRenderTrackId)
          await deleteUnusedDestinationRenderTrack(
            destinationRenderTrackId
          ).catch((cleanupError: unknown) =>
            console.error(
              "Failed to reconcile final Render Track",
              cleanupError
            )
          );
        void refreshProject();
        showToast({
          message: t(
            TERMINAL_FINALIZE_ERROR_TRANSLATION_KEYS[finalizeDraftErrorKind]
          )
        });
        onFinalizeSettled();
        return;
      }
      if (handleRenderSubmitError(error)) return;
      showToast({
        message:
          extractRenderErrorMessage(error) ??
          t("notifications.render_generation_failed.description")
      });
    } finally {
      setIsFinalizingDraft(false);
    }
  };

  return { finalizeDraft, isFinalizingDraft };
};
