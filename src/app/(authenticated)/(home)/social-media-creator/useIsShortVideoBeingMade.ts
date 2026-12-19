import { isShortVideoRendering } from "@domains/socialMediaCreator/utils/isShortVideoRendering";
import { ShortPipeline, ShortScene } from "@schemas/short";
import { useState } from "react";

export const useIsShortVideoBeingMade = ({
  shortId,
  isSceneRenderApproving,
  shortPipeline,
  shortScenes
}: {
  shortId: string | undefined;
  isSceneRenderApproving: boolean;
  shortPipeline: ShortPipeline | undefined;
  shortScenes: ShortScene[];
}): boolean => {
  const [shortIdWithVideoStarted, setShortIdWithVideoStarted] = useState<
    string | undefined
  >(undefined);
  const isVideoStageRunning =
    shortPipeline?.status === "running" &&
    (shortPipeline.stage === "scenes" || shortPipeline.stage === "export");
  const hasVideoOfThisShortStarted =
    shortId !== undefined && shortIdWithVideoStarted === shortId;
  const isShortVideoBeingMade =
    isSceneRenderApproving ||
    isShortVideoRendering({ shortPipeline, shortScenes }) ||
    (hasVideoOfThisShortStarted && isVideoStageRunning);

  const nextShortIdWithVideoStarted = isShortVideoBeingMade
    ? shortId
    : undefined;
  if (nextShortIdWithVideoStarted !== shortIdWithVideoStarted)
    setShortIdWithVideoStarted(nextShortIdWithVideoStarted);

  return isShortVideoBeingMade;
};
