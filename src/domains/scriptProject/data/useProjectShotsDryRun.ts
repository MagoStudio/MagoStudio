import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import {
  GenerateProjectShotsRequest,
  postGenerateProjectShots
} from "../api/postGenerateProjectShots";
import { STORYBOARD_STAGING_READ_POLL_INTERVAL_MS } from "../constants";
import { isAnySceneAwaitingStoryboardReading } from "../utils/isAnySceneAwaitingStoryboardReading";

export const useProjectShotsDryRun = (
  projectId: string | null | undefined,
  outputSize: [number, number],
  videoSettings?: Record<string, unknown>,
  sequential?: GenerateProjectShotsRequest["sequential"],
  enabled = true,
  timelineIds?: string[],
  isScenePreview = false
) => {
  return useQuery({
    queryKey: [
      ...queryKeys.projectState.shotsDryRun(
        projectId,
        outputSize,
        videoSettings,
        isScenePreview
      ),
      sequential,
      ...(timelineIds ? [timelineIds] : [])
    ],
    queryFn: () =>
      postGenerateProjectShots({
        projectId: projectId!,
        isDryRun: true,
        outputSize,
        videoSettings,
        sequential,
        timelineIds,
        isScenePreview
      }),
    enabled: !!projectId && enabled,
    refetchInterval: (query) =>
      isAnySceneAwaitingStoryboardReading(query.state.data)
        ? STORYBOARD_STAGING_READ_POLL_INTERVAL_MS
        : false
  });
};
