import { featureFlags } from "@config/featureFlags";
import { useComposeSoundtrack } from "@domains/scriptProject/useComposeSoundtrack";
import { usePinSoundtrackVersion } from "@domains/scriptProject/usePinSoundtrackVersion";
import { useProjectSoundtrack } from "@domains/scriptProject/useProjectSoundtrack";
import { buildSoundtrackFileName } from "@domains/scriptProject/utils/buildSoundtrackFileName";
import { clampSoundtrackDurationSeconds } from "@domains/scriptProject/utils/clampSoundtrackDurationSeconds";
import { findPinnedReadySoundtrackVersion } from "@domains/scriptProject/utils/findPinnedReadySoundtrackVersion";
import { downloadFile } from "@hooks/files/utils";
import { SoundtrackVersion } from "@schemas/scriptProject";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { queryKeys } from "@/queryKeys";

/**
 * The Director's soundtrack on a short: compose, pin and download versions with the
 * Director's own routes. The backend mixes the pinned track into the short's video, so the short
 * is refetched once a track lands (its plan then mixes it) or a pin changes.
 */
export const useShortSoundtrack = ({
  projectId,
  projectName
}: {
  projectId: string | null;
  projectName?: string;
}) => {
  const queryClient = useQueryClient();
  const [isSoundtrackDialogOpen, setIsSoundtrackDialogOpen] = useState(false);
  const [draftSoundtrackPrompt, setDraftSoundtrackPrompt] = useState("");

  const refetchShort = () => {
    if (!projectId) return;
    void queryClient.invalidateQueries({
      queryKey: queryKeys.shorts.byProjectId(projectId)
    });
  };

  const reopenSoundtrackDialogWithPrompt = ({ prompt }: { prompt: string }) => {
    setDraftSoundtrackPrompt(prompt);
    setIsSoundtrackDialogOpen(true);
  };

  const {
    mutate: composeSoundtrack,
    isPending: isSoundtrackComposeSubmitting
  } = useComposeSoundtrack({
    onEditRejectedPrompt: reopenSoundtrackDialogWithPrompt
  });
  const { mutate: pinSoundtrackVersion } = usePinSoundtrackVersion();

  const soundtrackQuery = useProjectSoundtrack({
    projectId: featureFlags.IS_SOUNDTRACK_ENABLED ? projectId : null,
    onRetryFailedSoundtrackVersion: (failedVersion) =>
      reopenSoundtrackDialogWithPrompt({ prompt: failedVersion.prompt }),
    onSoundtrackVersionsReady: refetchShort
  });
  const soundtrack = soundtrackQuery.data;

  const isSoundtrackComposing = (soundtrack?.versions ?? []).some(
    (version) => version.status === "pending"
  );
  return {
    soundtrack,
    pinnedSoundtrackVersion: findPinnedReadySoundtrackVersion(soundtrack),
    isSoundtrackComposing,
    isSoundtrackComposeSubmitting,
    isSoundtrackDialogOpen,
    openSoundtrackDialog: () => {
      setIsSoundtrackDialogOpen(true);
      void soundtrackQuery.refetch();
    },
    closeSoundtrackDialog: () => setIsSoundtrackDialogOpen(false),
    draftSoundtrackPrompt,
    setDraftSoundtrackPrompt,
    generateSoundtrack: () => {
      if (!projectId || !soundtrack) return;
      composeSoundtrack(
        {
          projectId,
          prompt: draftSoundtrackPrompt.trim(),
          durationSeconds: clampSoundtrackDurationSeconds({
            cutDurationSeconds: soundtrack.default_duration_s,
            minSeconds: soundtrack.min_duration_s,
            maxSeconds: soundtrack.max_duration_s
          })
        },
        { onSuccess: refetchShort }
      );
    },
    pinSoundtrackVersion: (assetId: string | null) => {
      if (!projectId) return;
      pinSoundtrackVersion({ projectId, assetId }, { onSuccess: refetchShort });
    },
    downloadSoundtrackVersion: (version: SoundtrackVersion) => {
      if (!version.url) return;
      void downloadFile(
        version.url,
        buildSoundtrackFileName(projectName, version.number)
      );
    }
  };
};
