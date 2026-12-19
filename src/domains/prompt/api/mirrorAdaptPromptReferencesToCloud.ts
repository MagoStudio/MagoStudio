import { backendCloudApi } from "@domains/cloud/backendCloudApi";
import {
  ensureCloudImageAsset,
  ensureMirroredShot,
  MirrorProgress
} from "@domains/cloud/mirrorService";
import { resolveCloudProjectImage } from "@domains/cloud/resolveCloudProjectImage";
import { resolveRenderContext } from "@domains/cloud/resolveRenderContext";

import { getLocalDesktopApi } from "@/platform/localDesktop";

import { MirroredAdaptPromptReference } from "../utils/adaptWithStaleCloudReferencesReplaced";

export interface MirroredSourceVideoContext {
  localAssetId: string;
  cloudSourceVideoLinkLocalId: string;
  cloudAssetId: string;
  cloudProjectId: string;
}

/**
 * Resolves and mirrors the source video's shot once, so a retry after a stale
 * reference only has to re-mirror that one asset instead of re-scanning the
 * whole local library. See the stale-reference retry loop in
 * adaptWithStaleCloudReferencesReplaced.ts.
 */
export const resolveMirroredSourceVideoContext = async ({
  sourceVideoTrackId,
  onProgress
}: {
  sourceVideoTrackId: string;
  onProgress?: MirrorProgress;
}): Promise<MirroredSourceVideoContext> => {
  const api = backendCloudApi();
  const projects = await getLocalDesktopApi().projects.listAll();
  const context = resolveRenderContext(projects, {
    outputTrackId: sourceVideoTrackId,
    inputTrackId: sourceVideoTrackId
  });
  if (!context)
    throw new Error("The source video could not be prepared for the cloud");

  const mirrored = await ensureMirroredShot(api, {
    localProjectId: context.projectId,
    projectName: context.projectName,
    localShotId: context.shotId,
    shotName: context.shotName,
    localAssetId: context.assetId,
    assetName: context.assetName,
    onProgress
  });
  return {
    localAssetId: context.assetId,
    cloudSourceVideoLinkLocalId: mirrored.cloudSourceVideoLinkLocalId,
    cloudAssetId: mirrored.cloudAssetId,
    cloudProjectId: mirrored.cloudProjectId
  };
};

export const mirrorAdaptPromptReferencesToCloud = async ({
  sourceVideoContext,
  cloudProjectId,
  referenceImageAssetIds,
  onProgress
}: {
  sourceVideoContext: MirroredSourceVideoContext | undefined;
  cloudProjectId?: string;
  referenceImageAssetIds: string[];
  onProgress?: MirrorProgress;
}): Promise<MirroredAdaptPromptReference[]> => {
  const api = backendCloudApi();
  const referenceImages = await Promise.all(
    referenceImageAssetIds.map(async (localAssetId) => {
      if (cloudProjectId)
        return resolveCloudProjectImage(
          api,
          cloudProjectId,
          localAssetId,
          onProgress
        );
      return {
        localAssetId,
        cloudAssetId: await ensureCloudImageAsset(
          api,
          localAssetId,
          sourceVideoContext?.cloudProjectId,
          onProgress
        )
      };
    })
  );
  if (!sourceVideoContext) return referenceImages;
  return [
    {
      localAssetId: sourceVideoContext.localAssetId,
      cloudAssetId: sourceVideoContext.cloudAssetId
    },
    ...referenceImages
  ];
};
