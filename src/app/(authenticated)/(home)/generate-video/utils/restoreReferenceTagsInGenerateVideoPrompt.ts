import { RenderSource } from "@domains/renders/types";
import { HAPPY_WAN_SHOT_RENDER_ENGINE } from "@domains/scriptProject/constants";
import { restoreReferenceTagsInHappyWanPrompt } from "@models/video/utils/restoreReferenceTagsInHappyWanPrompt";

import { restoreReferenceTagsInMinimaxPrompt } from "./restoreReferenceTagsInMinimaxPrompt";

export const restoreReferenceTagsInGenerateVideoPrompt = ({
  model,
  prompt,
  attachedSources
}: {
  model: string;
  prompt: string;
  attachedSources: RenderSource[];
}): string =>
  model === HAPPY_WAN_SHOT_RENDER_ENGINE
    ? restoreReferenceTagsInHappyWanPrompt({
        prompt,
        attachedReferenceImageCount: attachedSources.filter(
          (source) => source.type === "reference_frame"
        ).length,
        attachedReferenceVideoCount: 0,
        attachedReferenceAudioClipCount: attachedSources.filter(
          (source) => source.type === "reference_audio"
        ).length
      })
    : restoreReferenceTagsInMinimaxPrompt({ model, prompt });
