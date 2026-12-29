import { ProjectSoundtrack, SoundtrackVersion } from "@schemas/scriptProject";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { getProjectSoundtrack } from "../api/getProjectSoundtrack";
import { findSoundtrackVersionsFailedSincePreviousPoll } from "../utils/findSoundtrackVersionsFailedSincePreviousPoll";
import { resolveSoundtrackPollIntervalMs } from "../utils/resolveSoundtrackPollIntervalMs";

type Options = {
  onSoundtrackVersionsFailed: (failedVersions: SoundtrackVersion[]) => void;
  onSoundtrackVersionsReady?: () => void;
};

export const useProjectSoundtrack = (
  projectId: string | null | undefined,
  { onSoundtrackVersionsFailed, onSoundtrackVersionsReady }: Options
) => {
  const queryClient = useQueryClient();
  const soundtrackQueryKey = queryKeys.projectSoundtrack.byProjectId(projectId);

  return useQuery({
    queryKey: soundtrackQueryKey,
    queryFn: async () => {
      const previousSoundtrack =
        queryClient.getQueryData<ProjectSoundtrack>(soundtrackQueryKey);
      const nextSoundtrack = await getProjectSoundtrack(projectId!);
      const failedVersions = findSoundtrackVersionsFailedSincePreviousPoll({
        previousSoundtrackVersions: previousSoundtrack?.versions ?? [],
        nextSoundtrackVersions: nextSoundtrack.versions
      });
      if (failedVersions.length > 0) onSoundtrackVersionsFailed(failedVersions);
      const pendingAssetIdsBefore = new Set(
        (previousSoundtrack?.versions ?? [])
          .filter((version) => version.status === "pending")
          .map((version) => version.asset_id)
      );
      const hasPendingVersionBecomeReady = nextSoundtrack.versions.some(
        (version) =>
          version.status === "ready" &&
          pendingAssetIdsBefore.has(version.asset_id)
      );
      if (hasPendingVersionBecomeReady) onSoundtrackVersionsReady?.();
      return nextSoundtrack;
    },
    enabled: !!projectId,
    refetchInterval: (query) =>
      resolveSoundtrackPollIntervalMs(query.state.data)
  });
};
