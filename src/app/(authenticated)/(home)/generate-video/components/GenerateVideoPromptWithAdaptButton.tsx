import { useRoutedVideoPrompt } from "@domains/prompt/useRoutedVideoPrompt";
import { RenderSettingComponentProps } from "@home/components/renderSettingsComponents/interface";
import { PromptWithRewriteButton } from "@home/components/renderSettingsComponents/PromptWithRewriteButton";
import { VideoEngine } from "@models/video/types";

interface Props extends RenderSettingComponentProps<string | undefined> {
  engine: VideoEngine | "minimax_h3_local";
  durationSeconds?: number;
  aspect?: string;
  referenceImageAssetIds: string[];
  cloudAudioAssetIds?: string[];
  shouldStripReferenceTags?: boolean;
}

export const GenerateVideoPromptWithAdaptButton: React.FC<Props> = ({
  engine,
  referenceImageAssetIds,
  cloudAudioAssetIds,
  shouldStripReferenceTags,
  durationSeconds,
  aspect,
  ...props
}) => {
  const {
    adaptPrompt,
    undoAdaptPrompt,
    isAdaptingPrompt,
    canUndoAdaptPrompt,
    isRoutePending,
    routeLabel
  } = useRoutedVideoPrompt({
    value: props.value,
    onChange: props.setValue,
    referenceImageAssetIds,
    cloudAudioAssetIds,
    durationSeconds,
    aspect,
    engine,
    shouldStripReferenceTags
  });

  return (
    <PromptWithRewriteButton
      {...props}
      isRewriteButtonDisabled={isRoutePending}
      rewriteButtonSuffix={routeLabel}
      rewritePrompt={adaptPrompt}
      undoRewritePrompt={undoAdaptPrompt}
      isRewritingPrompt={isAdaptingPrompt}
      canUndoRewritePrompt={canUndoAdaptPrompt}
    />
  );
};
