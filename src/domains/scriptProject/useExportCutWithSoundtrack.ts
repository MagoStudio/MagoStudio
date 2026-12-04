import { useProject } from "@domains/project/useProject";
import { downloadFile } from "@hooks/files/utils";
import { useToast } from "@store/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { queryKeys } from "@/queryKeys";

import { postProjectCutExport } from "./api/postProjectCutExport";
import { buildProjectCutQueryOptions } from "./data/buildProjectCutQueryOptions";
import { buildCutWithSoundtrackFileName } from "./utils/buildCutWithSoundtrackFileName";
import { describeCutExportRefusal } from "./utils/describeCutExportRefusal";
import { readSoundtrackRequestErrorMessage } from "./utils/readSoundtrackRequestErrorMessage";
import { waitForCutExportUrl } from "./utils/waitForCutExportUrl";

/** Mixes the pinned soundtrack into the cut at a given music volume, and downloads the result.
 *
 * Applying a volume and downloading share one request: the backend hands back the file it
 * already has when nothing changed, so pressing Download after Apply costs no second mix. */
export const useExportCutWithSoundtrack = (projectId: string) => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();
  const queryClient = useQueryClient();
  const { data: project } = useProject(projectId);
  const [isDownloadingWithSoundtrack, setIsDownloadingWithSoundtrack] =
    useState(false);
  const [isApplyingSoundtrackGain, setIsApplyingSoundtrackGain] =
    useState(false);

  const readCurrentWithSoundtrackUrl = async () => {
    const cut = await queryClient.fetchQuery({
      ...buildProjectCutQueryOptions(projectId),
      staleTime: 0
    });
    return cut.export?.with_soundtrack?.url ?? null;
  };

  const mixCutWithSoundtrack = async (gainDb: number) => {
    try {
      const dispatch = await postProjectCutExport({
        projectId,
        isDryRun: false,
        soundtrack: { gainDb }
      });

      const refusal = describeCutExportRefusal(dispatch.refused);
      if (refusal) {
        showErrorToast({
          message: t(refusal.labelKey, {
            shots: refusal.shotNumbers.join(", ")
          })
        });
        return null;
      }

      const reusedUrl = dispatch.reused
        ? await readCurrentWithSoundtrackUrl()
        : null;
      if (reusedUrl) return reusedUrl;

      if (!dispatch.plan_id) {
        showErrorToast({
          message:
            dispatch.message ?? t("script_project.export_unavailable.label")
        });
        return null;
      }

      const mixedUrl = await waitForCutExportUrl({
        projectId,
        planId: dispatch.plan_id,
        variant: "with_soundtrack"
      });
      if (!mixedUrl) {
        showErrorToast({ message: t("script_project.export_timed_out.label") });
      }
      return mixedUrl;
    } catch (error) {
      showErrorToast({
        message:
          readSoundtrackRequestErrorMessage(error) ??
          t("script_project.export_failed_reason.label")
      });
      return null;
    } finally {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.projectCut.byProjectId(projectId)
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.projectSoundtrack.byProjectId(projectId)
      });
    }
  };

  const downloadCutWithSoundtrack = async (gainDb: number) => {
    setIsDownloadingWithSoundtrack(true);
    try {
      const mixedUrl = await mixCutWithSoundtrack(gainDb);
      if (mixedUrl) {
        await downloadFile(
          mixedUrl,
          buildCutWithSoundtrackFileName(project?.name)
        );
      }
    } finally {
      setIsDownloadingWithSoundtrack(false);
    }
  };

  const applySoundtrackGain = async (gainDb: number) => {
    setIsApplyingSoundtrackGain(true);
    try {
      await mixCutWithSoundtrack(gainDb);
    } finally {
      setIsApplyingSoundtrackGain(false);
    }
  };

  return {
    downloadCutWithSoundtrack,
    applySoundtrackGain,
    isDownloadingWithSoundtrack,
    isApplyingSoundtrackGain
  };
};
