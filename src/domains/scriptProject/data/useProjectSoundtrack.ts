import { ProjectSoundtrack, SoundtrackVersion } from "@schemas/scriptProject";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { getProjectSoundtrack } from "../api/getProjectSoundtrack";
import { findSoundtrackVersionsFailedSincePreviousPoll } from "../utils/findSoundtrackVersionsFailedSincePreviousPoll";
import { resolveSoundtrackPollIntervalMs } from "../utils/resolveSoundtrackPollIntervalMs";

type Options = {
  onSoundtrackVersionsFailed: (failedVersions: SoundtrackVersion[]) => void;
};

export const useProjectSoundtrack = (
  projectId: string | null | undefined,
  { onSoundtrackVersionsFailed }: Options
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
      return nextSoundtrack;
    },
    enabled: !!projectId,
    refetchInterval: (query) =>
      resolveSoundtrackPollIntervalMs(query.state.data)
  });
};
