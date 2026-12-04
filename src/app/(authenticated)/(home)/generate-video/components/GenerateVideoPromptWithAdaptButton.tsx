import { useAdaptableI2vPrompt } from "@domains/prompt/useAdaptableI2vPrompt";
import { RenderSettingComponentProps } from "@home/components/renderSettingsComponents/interface";
import { PromptWithRewriteButton } from "@home/components/renderSettingsComponents/PromptWithRewriteButton";
import { VideoEngine } from "@models/video/types";

interface Props extends RenderSettingComponentProps<string | undefined> {
  engine: VideoEngine;
  referenceImageAssetIds: string[];
}

export const GenerateVideoPromptWithAdaptButton: React.FC<Props> = ({
  engine,
  referenceImageAssetIds,
  ...props
}) => {
  const { adaptPrompt, undoAdaptPrompt, isAdaptingPrompt, canUndoAdaptPrompt } =
    useAdaptableI2vPrompt({
      value: props.value,
      onChange: props.setValue,
      referenceAssetIds: referenceImageAssetIds,
      engine
    });

  return (
    <PromptWithRewriteButton
      {...props}
      rewritePrompt={adaptPrompt}
      undoRewritePrompt={undoAdaptPrompt}
      isRewritingPrompt={isAdaptingPrompt}
      canUndoRewritePrompt={canUndoAdaptPrompt}
    />
  );
};
