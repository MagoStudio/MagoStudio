import { VideoEngine } from "@models/video/types";

import { usePostAdaptI2vPrompt } from "./data/usePostAdaptI2vPrompt";
import { TextModelRoute } from "./useTextModelRoute";
import { useUndoablePromptRewrite } from "./useUndoablePromptRewrite";
import { formatAdaptedPrompt } from "./utils/formatAdaptedPrompt";

export const useAdaptableI2vPrompt = ({
  value,
  cloudAudioAssetIds,
  onChange,
  referenceAssetIds,
  engine,
  route,
  durationSeconds,
  aspect,
  shouldStripReferenceTags = false
}: {
  value: string | undefined;
  cloudAudioAssetIds?: string[];
  onChange: (value: string | undefined) => void;
  referenceAssetIds: string[];
  engine: VideoEngine;
  route: TextModelRoute;
  durationSeconds?: number;
  aspect?: string;
  shouldStripReferenceTags?: boolean;
}) => {
  const { mutateAsync: adaptI2vPrompt, isPending: isAdaptingPrompt } =
    usePostAdaptI2vPrompt(route, cloudAudioAssetIds);

  const {
    rewritePrompt: adaptPrompt,
    undoRewritePrompt: undoAdaptPrompt,
    canUndoRewritePrompt: canUndoAdaptPrompt
  } = useUndoablePromptRewrite({
    value,
    onChange,
    rewritePrompt: async (prompt) => {
      const adaptedPrompt = await adaptI2vPrompt({
        prompt,
        reference_asset_ids: referenceAssetIds,
        engine,
        duration_s: durationSeconds,
        aspect
      });
      return formatAdaptedPrompt(
        engine,
        adaptedPrompt,
        shouldStripReferenceTags
      );
    },
    rewriteFailedMessageKey: "notifications.adapt_prompt_failed.description"
  });

  return {
    adaptPrompt,
    undoAdaptPrompt,
    isAdaptingPrompt,
    canUndoAdaptPrompt
  };
};
