import { useCloudSyncProgressToast } from "@domains/cloud/useCloudSyncProgressToast";
import { VideoEngine } from "@models/video/types";

import { markCloudAssetLinkStale } from "./api/markCloudAssetLinkStale";
import { useMirrorAdaptPromptReferencesToCloud } from "./data/useMirrorAdaptPromptReferencesToCloud";
import { usePostAdaptI2vPrompt } from "./data/usePostAdaptI2vPrompt";
import { useResolveMirroredSourceVideoContext } from "./data/useResolveMirroredSourceVideoContext";
import { useUndoablePromptRewrite } from "./useUndoablePromptRewrite";
import { adaptWithStaleCloudReferencesReplaced } from "./utils/adaptWithStaleCloudReferencesReplaced";
import { formatAdaptedPrompt } from "./utils/formatAdaptedPrompt";

export const useCloudAdaptableI2vPromptFromLocal = ({
  value,
  cloudAudioAssetIds,
  onChange,
  sourceVideoTrackId,
  cloudProjectId,
  cloudSourceVideoAssetId,
  referenceImageAssetIds,
  durationSeconds,
  aspect,
  shouldStripReferenceTags,
  cloudEngine
}: {
  value: string | undefined;
  cloudAudioAssetIds?: string[];
  onChange: (value: string | undefined) => void;
  sourceVideoTrackId: string | undefined;
  cloudProjectId?: string;
  cloudSourceVideoAssetId?: string;
  referenceImageAssetIds: string[];
  cloudEngine: VideoEngine;
  durationSeconds?: number;
  aspect?: string;
  shouldStripReferenceTags?: boolean;
}) => {
  const {
    mutateAsync: mirrorReferencesToCloud,
    isPending: isMirroringReferences
  } = useMirrorAdaptPromptReferencesToCloud();
  const {
    mutateAsync: resolveSourceVideoContext,
    isPending: isResolvingSourceVideoContext
  } = useResolveMirroredSourceVideoContext();
  const { mutateAsync: adaptI2vPrompt, isPending: isAdaptingOnCloud } =
    usePostAdaptI2vPrompt("cloud", cloudAudioAssetIds);
  const { onProgress: onCloudSyncProgress, dismiss: dismissCloudSyncToast } =
    useCloudSyncProgressToast();

  const {
    rewritePrompt: adaptPrompt,
    undoRewritePrompt: undoAdaptPrompt,
    canUndoRewritePrompt: canUndoAdaptPrompt
  } = useUndoablePromptRewrite({
    value,
    onChange,
    rewritePrompt: async (prompt) => {
      // A single Optimize action can mirror both a source video and several
      // reference images. Individual mirror helpers report "done" separately;
      // keep one sync toast open until the complete action finishes instead.
      const reportCloudSyncProgress: typeof onCloudSyncProgress = (step) => {
        if (step !== "done") onCloudSyncProgress(step);
      };

      try {
        let sourceVideoContext = sourceVideoTrackId
          ? await resolveSourceVideoContext({
              sourceVideoTrackId,
              onProgress: reportCloudSyncProgress
            })
          : undefined;
        const adaptedPrompt = await adaptWithStaleCloudReferencesReplaced({
          mirrorReferences: () =>
            mirrorReferencesToCloud({
              sourceVideoContext,
              cloudProjectId,
              referenceImageAssetIds,
              onProgress: reportCloudSyncProgress
            }),
          adapt: (cloudAssetIds) =>
            adaptI2vPrompt({
              prompt,
              reference_asset_ids: cloudSourceVideoAssetId
                ? [cloudSourceVideoAssetId, ...cloudAssetIds]
                : cloudAssetIds,
              engine: cloudEngine,
              duration_s: durationSeconds,
              aspect
            }),
          markReferenceStale: async (localAssetId) => {
            const isStaleSourceVideo =
              sourceVideoTrackId &&
              localAssetId === sourceVideoContext?.localAssetId;
            await markCloudAssetLinkStale(
              isStaleSourceVideo && sourceVideoContext
                ? sourceVideoContext.cloudSourceVideoLinkLocalId
                : localAssetId
            );
            if (isStaleSourceVideo)
              sourceVideoContext = await resolveSourceVideoContext({
                sourceVideoTrackId,
                onProgress: reportCloudSyncProgress
              });
          }
        });
        return formatAdaptedPrompt(
          cloudEngine,
          adaptedPrompt,
          shouldStripReferenceTags
        );
      } finally {
        dismissCloudSyncToast();
      }
    },
    rewriteFailedMessageKey: "notifications.adapt_prompt_failed.description"
  });

  return {
    adaptPrompt,
    undoAdaptPrompt,
    // Resolving the source context can encode, upload and ingest the source
    // video before the adaptation request is sent. Keep the button visibly
    // busy for that whole operation, not only for the final two mutations.
    isAdaptingPrompt:
      isResolvingSourceVideoContext ||
      isMirroringReferences ||
      isAdaptingOnCloud,
    canUndoAdaptPrompt
  };
};
