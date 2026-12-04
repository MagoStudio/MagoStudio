import { SoundtrackVersion } from "@schemas/scriptProject";
import { useToast } from "@store/useToast";
import { useTranslation } from "react-i18next";

import { useProjectSoundtrack as useProjectSoundtrackQuery } from "./data/useProjectSoundtrack";

type Params = {
  projectId: string | null;
  onRetryFailedSoundtrackVersion: (failedVersion: SoundtrackVersion) => void;
};

export const useProjectSoundtrack = ({
  projectId,
  onRetryFailedSoundtrackVersion
}: Params) => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();

  return useProjectSoundtrackQuery(projectId, {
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
