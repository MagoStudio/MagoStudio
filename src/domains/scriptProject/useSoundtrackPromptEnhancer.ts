import { useUndoablePromptRewrite } from "@domains/prompt/useUndoablePromptRewrite";

import { useEnhanceSoundtrackPrompt } from "./data/useEnhanceSoundtrackPrompt";

export const useSoundtrackPromptEnhancer = ({
  projectId,
  prompt,
  durationSeconds,
  onPromptChange
}: {
  projectId: string;
  prompt: string;
  durationSeconds: number | null;
  onPromptChange: (prompt: string) => void;
}) => {
  const { mutateAsync: enhanceSoundtrackPrompt, isPending } =
    useEnhanceSoundtrackPrompt();

  const { rewritePrompt, undoRewritePrompt, canUndoRewritePrompt } =
    useUndoablePromptRewrite({
      value: prompt,
      onChange: (rewrittenPrompt) => onPromptChange(rewrittenPrompt ?? ""),
      rewritePrompt: (promptToEnhance) =>
        enhanceSoundtrackPrompt({
          projectId,
          prompt: promptToEnhance,
          durationSeconds
        }),
      rewriteFailedMessageKey: "script_project.soundtrack.enhance_failed.label"
    });

  return {
    enhancePrompt: rewritePrompt,
    undoEnhancePrompt: undoRewritePrompt,
    canUndoEnhancePrompt: canUndoRewritePrompt,
    isEnhancingPrompt: isPending
  };
};
