import { featureFlags } from "@config/featureFlags";
import { useProject } from "@domains/project/useProject";
import { useComposeSoundtrack } from "@domains/scriptProject/useComposeSoundtrack";
import { useDeleteSoundtrackVersion } from "@domains/scriptProject/useDeleteSoundtrackVersion";
import { useExportCutWithSoundtrack } from "@domains/scriptProject/useExportCutWithSoundtrack";
import { usePinSoundtrackVersion } from "@domains/scriptProject/usePinSoundtrackVersion";
import { useProjectCut } from "@domains/scriptProject/useProjectCut";
import { useProjectSoundtrack } from "@domains/scriptProject/useProjectSoundtrack";
import { buildSoundtrackFileName } from "@domains/scriptProject/utils/buildSoundtrackFileName";
import { clampSoundtrackDurationSeconds } from "@domains/scriptProject/utils/clampSoundtrackDurationSeconds";
import { findPinnedReadySoundtrackVersion } from "@domains/scriptProject/utils/findPinnedReadySoundtrackVersion";
import { resolveSoundtrackLaneState } from "@domains/scriptProject/utils/resolveSoundtrackLaneState";
import { shouldShowSoundtrackGainApply } from "@domains/scriptProject/utils/shouldShowSoundtrackGainApply";
import { framesToSeconds } from "@domains/scriptProject/utils/snapShotFrames";
import { downloadFile } from "@hooks/files/utils";
import { SoundtrackVersion } from "@schemas/scriptProject";
import { isSoundtrackMutedByProjectIdAtom } from "@store/atoms";
import { useToast } from "@store/useToast";
import { useAtom } from "jotai";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useSoundtrackDialogState } from "./useSoundtrackDialogState";

type Params = {
  projectId: string;
  visibleShotCount: number;
  totalDurationFrames: number;
};

export const useTimelineSoundtrack = ({
  projectId,
  visibleShotCount,
  totalDurationFrames
}: Params) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { data: project } = useProject(projectId);
  const { data: cut } = useProjectCut(projectId);
  const { soundtrackDialog, updateSoundtrackDialog } =
    useSoundtrackDialogState(projectId);
  const [chosenSoundtrackGainDbOverride, setChosenSoundtrackGainDbOverride] =
    useState<number | null>(null);
  const [isSoundtrackMutedByProjectId, setIsSoundtrackMutedByProjectId] =
    useAtom(isSoundtrackMutedByProjectIdAtom);
  const isSoundtrackMuted = isSoundtrackMutedByProjectId[projectId] ?? false;

  const reopenSoundtrackDialogWithPrompt = ({ prompt }: { prompt: string }) =>
    updateSoundtrackDialog({
      isSoundtrackDialogOpen: true,
      draftSoundtrackPrompt: prompt
    });

  const {
    mutate: composeSoundtrack,
    isPending: isSoundtrackComposeSubmitting
  } = useComposeSoundtrack({
    onEditRejectedPrompt: reopenSoundtrackDialogWithPrompt
  });
  const { mutate: pinSoundtrackVersion } = usePinSoundtrackVersion();
  const { mutate: deleteSoundtrackVersion } = useDeleteSoundtrackVersion();
  const {
    downloadCutWithSoundtrack,
    applySoundtrackGain,
    isDownloadingWithSoundtrack,
    isApplyingSoundtrackGain
  } = useExportCutWithSoundtrack(projectId);

  const soundtrackQuery = useProjectSoundtrack({
    projectId: featureFlags.IS_SOUNDTRACK_ENABLED ? projectId : null,
    onRetryFailedSoundtrackVersion: (failedVersion) => {
      const failedVersionDurationSeconds =
        failedVersion.duration_s ?? failedVersion.cut_duration_s;
      if (failedVersionDurationSeconds === null) {
        reopenSoundtrackDialogWithPrompt({ prompt: failedVersion.prompt });
        return;
      }
      composeSoundtrack({
        projectId,
        prompt: failedVersion.prompt,
        durationSeconds: failedVersionDurationSeconds
      });
    }
  });
  const storedSoundtrack = soundtrackQuery.data;

  const soundtrack =
    storedSoundtrack && project?.origin === "local"
      ? {
          ...storedSoundtrack,
          default_duration_s: framesToSeconds(totalDurationFrames)
        }
      : storedSoundtrack;
  const soundtrackVersionsOldestFirst = soundtrack?.versions ?? [];
  const pinnedSoundtrackVersion = findPinnedReadySoundtrackVersion(soundtrack);
  const isSoundtrackGenerating = soundtrackVersionsOldestFirst.some(
    (version) => version.status === "pending"
  );
  const soundtrackVersionInCutDownloads = isSoundtrackMuted
    ? null
    : pinnedSoundtrackVersion;
  const currentCutDurationSeconds = soundtrack?.default_duration_s ?? 0;
  const exportWithSoundtrack = cut?.export?.with_soundtrack;
  const chosenSoundtrackGainDb =
    chosenSoundtrackGainDbOverride ??
    exportWithSoundtrack?.gain_db ??
    soundtrack?.gain_db ??
    null;

  const confirmAndDeleteSoundtrackVersion = (version: SoundtrackVersion) =>
    showToast({
      message: t("script_project.soundtrack_delete_confirm.description", {
        name: t("script_project.version_number.label", {
          number: version.number
        })
      }),
      showTimer: false,
      autoDismiss: false,
      onCancel: () =>
        deleteSoundtrackVersion({ projectId, assetId: version.asset_id }),
      onCancelText: t("actions.delete.label"),
      onSubmitText: t("actions.cancel.label"),
      cancelActionAppearance: "danger",
      submitActionAppearance: "neutral"
    });

  const downloadSoundtrackVersion = (version: SoundtrackVersion) => {
    if (!version.url) return;
    void downloadFile(
      version.url,
      buildSoundtrackFileName(project?.name, version.number)
    );
  };

  return {
    soundtrack,
    soundtrackLaneState: resolveSoundtrackLaneState({
      isSoundtrackGenerating,
      pinnedSoundtrackVersion,
      hasReadySoundtrackVersion: soundtrackVersionsOldestFirst.some(
        (version) => version.status === "ready"
      ),
      currentCutDurationSeconds,
      visibleShotCount
    }),
    pinnedSoundtrackVersion,
    soundtrackVersionInCutDownloads,
    soundtrackFilesAddedToSeparateFiles: soundtrackVersionInCutDownloads?.url
      ? [
          {
            name: buildSoundtrackFileName(
              project?.name,
              soundtrackVersionInCutDownloads.number
            ),
            url: soundtrackVersionInCutDownloads.url
          }
        ]
      : [],
    isSoundtrackMuted,
    toggleSoundtrackMuted: () =>
      setIsSoundtrackMutedByProjectId((previous) => ({
        ...previous,
        [projectId]: !isSoundtrackMuted
      })),
    isSoundtrackGenerating,
    isSoundtrackComposeSubmitting,
    soundtrackDialog,
    openSoundtrackDialog: () => {
      updateSoundtrackDialog({ isSoundtrackDialogOpen: true });
      void soundtrackQuery.refetch();
    },
    openSoundtrackDialogWithPinnedVersionPrompt: () => {
      updateSoundtrackDialog({
        isSoundtrackDialogOpen: true,
        draftSoundtrackPrompt:
          pinnedSoundtrackVersion?.prompt ??
          soundtrackDialog.draftSoundtrackPrompt
      });
      void soundtrackQuery.refetch();
    },
    closeSoundtrackDialog: () =>
      updateSoundtrackDialog({ isSoundtrackDialogOpen: false }),
    setDraftSoundtrackPrompt: (draftSoundtrackPrompt: string) =>
      updateSoundtrackDialog({ draftSoundtrackPrompt }),
    generateSoundtrackForWholeCut: () => {
      if (!soundtrack) return;
      composeSoundtrack({
        projectId,
        prompt: soundtrackDialog.draftSoundtrackPrompt.trim(),
        durationSeconds: clampSoundtrackDurationSeconds({
          cutDurationSeconds: currentCutDurationSeconds,
          minSeconds: soundtrack.min_duration_s,
          maxSeconds: soundtrack.max_duration_s
        })
      });
    },
    pinSoundtrackVersion: (assetId: string | null) =>
      pinSoundtrackVersion({ projectId, assetId }),
    downloadSoundtrackVersion,
    deleteSoundtrackVersion: featureFlags.IS_SOUNDTRACK_VERSION_DELETE_ENABLED
      ? confirmAndDeleteSoundtrackVersion
      : undefined,
    chosenSoundtrackGainDb,
    isSoundtrackGainApplyShown:
      chosenSoundtrackGainDb !== null &&
      shouldShowSoundtrackGainApply({
        chosenGainDb: chosenSoundtrackGainDb,
        exportWithSoundtrack
      }),
    isApplyingSoundtrackGain,
    setChosenSoundtrackGainDb: setChosenSoundtrackGainDbOverride,
    applySoundtrackGain: () => {
      if (chosenSoundtrackGainDb === null) return;
      void applySoundtrackGain(chosenSoundtrackGainDb);
    },
    downloadCutWithSoundtrack: () => {
      if (chosenSoundtrackGainDb === null) return;
      void downloadCutWithSoundtrack(chosenSoundtrackGainDb);
    },
    isDownloadingWithSoundtrack
  };
};
