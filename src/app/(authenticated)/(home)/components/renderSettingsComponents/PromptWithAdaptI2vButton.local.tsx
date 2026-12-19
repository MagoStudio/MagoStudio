import { useRoutedVideoPrompt } from "@domains/prompt/useRoutedVideoPrompt";
import { useSourceVideoAssetId } from "@domains/track/useSourceVideoAssetId";
import { useSourceVideoTrackId } from "@domains/track/useSourceVideoTrackId";
import { referenceFrameAssetIdsFromSources } from "@models/video/referenceFrameAssetIdsFromSources";
import { VideoEngine } from "@models/video/types";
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
  const sourceVideoTrackId = useSourceVideoTrackId();
  const sourceVideoAssetId = useSourceVideoAssetId();
  const isVideoReferenceEnabled =
    props.allValues?.use_video_reference !== false;
  const referenceImageAssetIds = referenceFrameAssetIdsFromSources(sources);
  const engine =
    props.specificConfig?.adaptEngine ??
    (props.allValues?.mago_engine as VideoEngine | undefined) ??
    selectedModel.name;

  const active = useRoutedVideoPrompt({
    value: props.value,
    onChange: props.setValue,
    engine,
    referenceImageAssetIds,
    sourceVideoTrackId: isVideoReferenceEnabled
      ? sourceVideoTrackId
      : undefined,
    sourceVideoAssetId: isVideoReferenceEnabled ? sourceVideoAssetId : undefined
  });
  return (
    <PromptWithRewriteButton
      {...props}
      rewritePrompt={active.adaptPrompt}
      undoRewritePrompt={active.undoAdaptPrompt}
      isRewritingPrompt={active.isAdaptingPrompt}
      canUndoRewritePrompt={active.canUndoAdaptPrompt}
      isRewriteButtonDisabled={active.isRoutePending || !active.hasAnyReference}
      rewriteButtonSuffix={active.routeLabel}
    />
  );
};
