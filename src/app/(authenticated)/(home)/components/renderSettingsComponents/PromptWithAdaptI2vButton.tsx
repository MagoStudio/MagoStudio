import { useRoutedVideoPrompt } from "@domains/prompt/useRoutedVideoPrompt";
import { useSourceVideoAssetId } from "@domains/track/useSourceVideoAssetId";
import { referenceFrameAssetIdsFromSources } from "@models/video/referenceFrameAssetIdsFromSources";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useAtomValue } from "jotai";

import { RenderSettingComponentProps } from "./interface";
import { PromptWithRewriteButton } from "./PromptWithRewriteButton";

export const PromptWithAdaptI2vButton: React.FC<
  RenderSettingComponentProps<string | undefined>
> = (props) => {
  const { sourceImagesAtom, selectedModelAtom } = useRenderSettingsAtoms();
  const sources = useAtomValue(sourceImagesAtom);
  const selectedModel = useAtomValue(selectedModelAtom);
  const sourceVideoAssetId = useSourceVideoAssetId();
  const isVideoReferenceEnabled =
    props.allValues?.use_video_reference !== false;

  const {
    adaptPrompt,
    undoAdaptPrompt,
    isAdaptingPrompt,
    canUndoAdaptPrompt,
    isRoutePending,
    routeLabel,
    hasAnyReference
  } = useRoutedVideoPrompt({
    value: props.value,
    onChange: props.setValue,
    sourceVideoAssetId: isVideoReferenceEnabled
      ? sourceVideoAssetId
      : undefined,
    referenceImageAssetIds: referenceFrameAssetIdsFromSources(sources),
    engine: selectedModel.name
  });

  return (
    <PromptWithRewriteButton
      {...props}
      rewritePrompt={adaptPrompt}
      undoRewritePrompt={undoAdaptPrompt}
      isRewritingPrompt={isAdaptingPrompt}
      canUndoRewritePrompt={canUndoAdaptPrompt}
      isRewriteButtonDisabled={isRoutePending || !hasAnyReference}
      rewriteButtonSuffix={routeLabel}
    />
  );
};
