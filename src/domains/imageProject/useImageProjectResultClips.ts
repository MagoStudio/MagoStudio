import { useProject } from "@domains/project/useProject";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { isLocalApp } from "@/platform/localDesktop";
import { isCloudRenderAvailable } from "@/platform/renderTarget";
import { queryKeys } from "@/queryKeys";

import { recoverLocalCloudImageProjectRenders } from "./api/localCloudImageProjectRenders";
import { collectImageProjectResultClips } from "./utils/collectImageProjectResultClips";

const RECOVERY_POLL_INTERVAL_MS = 5000;

export const useImageProjectResultClips = (projectId: string | undefined) => {
  const queryClient = useQueryClient();
  const { data: origin } = useProject(projectId, (project) => project.origin);
  const projectKey = queryKeys.project.byId(projectId);
  useQuery({
    queryKey: [...projectKey, "cloud-image-recovery"],
    enabled:
      !!projectId &&
      isLocalApp &&
      origin === "local" &&
      isCloudRenderAvailable(),
    queryFn: async () => {
      if (!projectId) return 0;
      const { recovered, remaining } =
        await recoverLocalCloudImageProjectRenders(projectId);
      if (recovered) {
        void queryClient.invalidateQueries({
          queryKey: projectKey,
          exact: true
        });
        void queryClient.invalidateQueries({ queryKey: queryKeys.balance.all });
      }
      return remaining.length;
    },
    refetchInterval: (query) =>
      query.state.data ? RECOVERY_POLL_INTERVAL_MS : false
  });
  return useProject(projectId, collectImageProjectResultClips);
};
