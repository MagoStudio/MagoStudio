import { useState } from "react";

type SceneNumbersApprovedForVideo = {
  shortId: string;
  sceneNumbers: number[];
  hasApprovedVideoStartedBeingMade: boolean;
};

export const useSceneNumbersApprovedForVideo = ({
  shortId,
  isShortVideoBeingMade
}: {
  shortId: string | undefined;
  isShortVideoBeingMade: boolean;
}) => {
  const [approvedScenes, setApprovedScenes] =
    useState<SceneNumbersApprovedForVideo | null>(null);
  const areApprovedScenesForThisShort =
    approvedScenes !== null && approvedScenes.shortId === shortId;

  const hasApprovedVideoJustStartedBeingMade =
    areApprovedScenesForThisShort &&
    isShortVideoBeingMade &&
    !approvedScenes.hasApprovedVideoStartedBeingMade;
  const hasApprovedVideoStoppedBeingMade =
    areApprovedScenesForThisShort &&
    !isShortVideoBeingMade &&
    approvedScenes.hasApprovedVideoStartedBeingMade;
  const areApprovedScenesForAnotherShort =
    approvedScenes !== null && !areApprovedScenesForThisShort;

  if (hasApprovedVideoJustStartedBeingMade)
    setApprovedScenes({
      ...approvedScenes,
      hasApprovedVideoStartedBeingMade: true
    });
  if (hasApprovedVideoStoppedBeingMade || areApprovedScenesForAnotherShort)
    setApprovedScenes(null);

  const rememberSceneNumbersApprovedForVideo = (sceneNumbers: number[]) => {
    if (shortId === undefined || sceneNumbers.length === 0) return;
    setApprovedScenes({
      shortId,
      sceneNumbers,
      hasApprovedVideoStartedBeingMade: false
    });
  };

  return {
    sceneNumbersApprovedForVideo:
      areApprovedScenesForThisShort && !hasApprovedVideoStoppedBeingMade
        ? approvedScenes.sceneNumbers
        : null,
    rememberSceneNumbersApprovedForVideo
  };
};
