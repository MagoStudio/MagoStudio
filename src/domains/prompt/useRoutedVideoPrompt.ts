import { useProject } from "@domains/project/useProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { VideoEngine } from "@models/video/types";

import { isLocalApp } from "@/platform/localDesktop";

import { useAdaptableI2vPrompt } from "./useAdaptableI2vPrompt";
import { useCloudAdaptableI2vPromptFromLocal } from "./useCloudAdaptableI2vPromptFromLocal";
import { useTextModelRoute } from "./useTextModelRoute";
import { buildAdaptPromptReferenceAssetIds } from "./utils/buildAdaptPromptReferenceAssetIds";

// Desktop image uploads start in the library even in a Cloud project.
// Cloud projects already own their source video and audio clips.
export const useRoutedVideoPrompt = ({
  engine: requestedEngine,
  sourceVideoAssetId,
  sourceVideoTrackId,
  referenceImageAssetIds,
  ...options
}: Omit<
  Parameters<typeof useAdaptableI2vPrompt>[0],
  "referenceAssetIds" | "route" | "engine"
> & {
  engine: VideoEngine | "minimax_h3_local";
  sourceVideoAssetId?: string;
  sourceVideoTrackId?: string;
  referenceImageAssetIds: string[];
}) => {
  const projectId = useSelectedProjectId();
  const { data: origin } = useProject(
    projectId,
    (project) => project.origin ?? "local"
  );
  const preference = useTextModelRoute();
  const localProject = isLocalApp && origin === "local";
  const pending = preference.isRoutePending || (isLocalApp && !origin);
  const route = preference.route;
  const mirror =
    isLocalApp &&
    route === "cloud" &&
    (localProject || referenceImageAssetIds.length > 0);
  const engine =
    requestedEngine === "minimax_h3_local"
      ? VideoEngine.minimax_reference
      : requestedEngine;
  const referenceAssetIds = buildAdaptPromptReferenceAssetIds({
    sourceVideoAssetId,
    referenceImageAssetIds
  });
  const direct = useAdaptableI2vPrompt({
    ...options,
    referenceAssetIds,
    engine,
    route
  });
  const mirrored = useCloudAdaptableI2vPromptFromLocal({
    ...options,
    sourceVideoTrackId: localProject ? sourceVideoTrackId : undefined,
    cloudProjectId: localProject ? undefined : projectId,
    cloudSourceVideoAssetId: localProject ? undefined : sourceVideoAssetId,
    referenceImageAssetIds,
    cloudEngine: engine
  });
  const active = mirror ? mirrored : direct;
  return {
    ...active,
    adaptPrompt: async () => {
      if (!pending) await active.adaptPrompt();
    },
    isRoutePending: pending,
    routeLabel: pending ? undefined : preference.routeLabel,
    hasAnyReference:
      mirror && localProject
        ? !!sourceVideoTrackId || referenceImageAssetIds.length > 0
        : referenceAssetIds.length > 0
  };
};
