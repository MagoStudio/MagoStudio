import { SoundtrackVersion } from "@schemas/scriptProject";
import { useToast } from "@store/useToast";
import { useTranslation } from "react-i18next";

import { useProjectSoundtrack as useProjectSoundtrackQuery } from "./data/useProjectSoundtrack";

type Params = {
  projectId: string | null;
  onRetryFailedSoundtrackVersion: (failedVersion: SoundtrackVersion) => void;
  onSoundtrackVersionsReady?: () => void;
};

export const useProjectSoundtrack = ({
  projectId,
  onRetryFailedSoundtrackVersion,
  onSoundtrackVersionsReady
}: Params) => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();

  return useProjectSoundtrackQuery(projectId, {
    onSoundtrackVersionsReady,
    onSoundtrackVersionsFailed: (failedVersions) =>
      failedVersions.forEach((failedVersion) =>
        showErrorToast({
          message:
            failedVersion.error ??
            t("script_project.soundtrack_generation_failed.description"),
          onRetry: () => onRetryFailedSoundtrackVersion(failedVersion)
        })
      )
  });
};
