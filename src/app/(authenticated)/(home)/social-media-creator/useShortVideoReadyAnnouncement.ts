import {
  isSameShortRenderObservation,
  pickShortRenderChange,
  ShortRenderObservation
} from "@domains/socialMediaCreator/utils/pickShortRenderChange";
import { ShortPipelineStatus } from "@schemas/short";
import { getNotificationSoundPath } from "@utils/notificationSound";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export const useShortVideoReadyAnnouncement = ({
  shortId,
  hasShortLoaded,
  isShortVideoBeingRendered,
  shortPipelineStatus
}: {
  shortId: string | undefined;
  hasShortLoaded: boolean;
  isShortVideoBeingRendered: boolean;
  shortPipelineStatus: ShortPipelineStatus | undefined;
}) => {
  const { t } = useTranslation();
  const currentObservation: ShortRenderObservation = {
    shortId,
    hasShortLoaded,
    isShortVideoBeingRendered
  };
  const [previousObservation, setPreviousObservation] =
    useState(currentObservation);
  const [finishedVideoCount, setFinishedVideoCount] = useState(0);

  if (!isSameShortRenderObservation(previousObservation, currentObservation)) {
    setPreviousObservation(currentObservation);
    const hasVideoMakingFinishedWithVideo =
      pickShortRenderChange({ previousObservation, currentObservation }) ===
        "renderFinished" && shortPipelineStatus === "done";
    if (hasVideoMakingFinishedWithVideo)
      setFinishedVideoCount((videoCount) => videoCount + 1);
  }

  const videoReadyTabTitle = t("social_media_creator.videoWait.readyTabTitle");

  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: the notification sound plays outside React, once per newly finished video
  useEffect(() => {
    const hasAnyVideoFinished = finishedVideoCount > 0;
    if (!hasAnyVideoFinished) return;
    new Audio(getNotificationSoundPath())
      .play()
      .catch((err: unknown) =>
        console.warn("The video ready sound could not play:", err)
      );
  }, [finishedVideoCount]);

  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: the browser tab title and the tab's visibility events live outside React
  useEffect(() => {
    const hasVideoFinishedInHiddenTab =
      finishedVideoCount > 0 && document.hidden;
    if (!hasVideoFinishedInHiddenTab) return;
    const titleBeforeVideoReady = document.title;
    document.title = videoReadyTabTitle;
    const restoreTitleIfStillVideoReady = () => {
      if (document.title === videoReadyTabTitle)
        document.title = titleBeforeVideoReady;
    };
    const restoreTitleWhenTabShown = () => {
      if (document.hidden) return;
      restoreTitleIfStillVideoReady();
      document.removeEventListener(
        "visibilitychange",
        restoreTitleWhenTabShown
      );
    };
    document.addEventListener("visibilitychange", restoreTitleWhenTabShown);
    return () => {
      document.removeEventListener(
        "visibilitychange",
        restoreTitleWhenTabShown
      );
      restoreTitleIfStillVideoReady();
    };
  }, [finishedVideoCount, videoReadyTabTitle]);
};
