import { pickOldestRunningSceneRenderQueuedAtMs } from "@domains/socialMediaCreator/utils/pickOldestRunningSceneRenderQueuedAtMs";
import { SceneRenderQueueItem } from "@domains/socialMediaCreator/utils/pickSceneRenderProgressPercent";
import {
  isSameShortRenderObservation,
  pickShortRenderChange,
  ShortRenderObservation
} from "@domains/socialMediaCreator/utils/pickShortRenderChange";
import {
  PastShortVideoMakingTime,
  predictShortVideoMakingTimeMinutes
} from "@domains/socialMediaCreator/utils/predictShortVideoMakingTimeMinutes";
import { ShortPipelineStatus } from "@schemas/short";
import { useEffect, useState } from "react";

const SHORT_VIDEO_MAKING_TIMES_STORAGE_KEY =
  "social-media-creator-video-making-times";
const SHORT_VIDEO_MAKING_STARTS_STORAGE_KEY =
  "social-media-creator-video-making-starts";
const KEPT_PAST_VIDEO_MAKING_TIME_COUNT = 20;
const KEPT_VIDEO_MAKING_START_COUNT = 20;

type VideoMakingStartedAtByShortId = Record<string, number>;

const readSavedJson = <T>(storageKey: string, emptyValue: T): T => {
  const isRenderingOnServer = typeof window === "undefined";
  if (isRenderingOnServer) return emptyValue;
  try {
    return JSON.parse(
      window.localStorage.getItem(storageKey) ?? JSON.stringify(emptyValue)
    ) as T;
  } catch (err) {
    console.warn(`The saved ${storageKey} could not be read:`, err);
    return emptyValue;
  }
};

const withoutShort = (
  videoMakingStartedAtByShortId: VideoMakingStartedAtByShortId,
  shortId: string
) =>
  Object.fromEntries(
    Object.entries(videoMakingStartedAtByShortId).filter(
      ([savedShortId]) => savedShortId !== shortId
    )
  );

const withShortStartedAt = ({
  videoMakingStartedAtByShortId,
  shortId,
  startedAt
}: {
  videoMakingStartedAtByShortId: VideoMakingStartedAtByShortId;
  shortId: string;
  startedAt: number;
}) =>
  Object.fromEntries([
    ...Object.entries(withoutShort(videoMakingStartedAtByShortId, shortId))
      .toSorted(([, first], [, second]) => first - second)
      .slice(-(KEPT_VIDEO_MAKING_START_COUNT - 1)),
    [shortId, startedAt]
  ]);

export const useShortVideoMakingTimePrediction = ({
  shortId,
  hasShortLoaded,
  isShortVideoBeingRendered,
  shortPipelineStatus,
  sceneCount,
  shortSceneRenderQueueItems,
  currentTime
}: {
  shortId: string | undefined;
  hasShortLoaded: boolean;
  isShortVideoBeingRendered: boolean;
  shortPipelineStatus: ShortPipelineStatus | undefined;
  sceneCount: number;
  shortSceneRenderQueueItems: SceneRenderQueueItem[];
  currentTime: number;
}) => {
  const [pastVideoMakingTimes, setPastVideoMakingTimes] = useState(() =>
    readSavedJson<PastShortVideoMakingTime[]>(
      SHORT_VIDEO_MAKING_TIMES_STORAGE_KEY,
      []
    )
  );
  const [videoMakingStartedAtByShortId, setVideoMakingStartedAtByShortId] =
    useState(() =>
      readSavedJson<VideoMakingStartedAtByShortId>(
        SHORT_VIDEO_MAKING_STARTS_STORAGE_KEY,
        {}
      )
    );
  const currentObservation: ShortRenderObservation = {
    shortId,
    hasShortLoaded,
    isShortVideoBeingRendered
  };
  const [previousObservation, setPreviousObservation] =
    useState(currentObservation);
  const savedVideoMakingStartedAt =
    shortId === undefined ? undefined : videoMakingStartedAtByShortId[shortId];

  if (!isSameShortRenderObservation(previousObservation, currentObservation)) {
    setPreviousObservation(currentObservation);
    const shortRenderChange = pickShortRenderChange({
      previousObservation,
      currentObservation
    });
    const hasSavedStartOfFinishedRender =
      shortId !== undefined &&
      hasShortLoaded &&
      !isShortVideoBeingRendered &&
      savedVideoMakingStartedAt !== undefined;
    if (shortRenderChange === "renderStarted" && shortId !== undefined)
      setVideoMakingStartedAtByShortId(
        withShortStartedAt({
          videoMakingStartedAtByShortId,
          shortId,
          startedAt: currentTime
        })
      );
    const isMeasuredVideoMakingDone =
      shortRenderChange === "renderFinished" &&
      shortPipelineStatus === "done" &&
      savedVideoMakingStartedAt !== undefined;
    if (isMeasuredVideoMakingDone)
      setPastVideoMakingTimes([
        ...pastVideoMakingTimes.slice(-(KEPT_PAST_VIDEO_MAKING_TIME_COUNT - 1)),
        {
          videoMakingTimeMs: currentTime - savedVideoMakingStartedAt,
          sceneCount
        }
      ]);
    if (hasSavedStartOfFinishedRender)
      setVideoMakingStartedAtByShortId(
        withoutShort(videoMakingStartedAtByShortId, shortId)
      );
  }

  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: local storage is written after render, once per newly measured video making time
  useEffect(() => {
    window.localStorage.setItem(
      SHORT_VIDEO_MAKING_TIMES_STORAGE_KEY,
      JSON.stringify(pastVideoMakingTimes)
    );
  }, [pastVideoMakingTimes]);

  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: local storage keeps each Short's render start so a reopened tab resumes the countdown
  useEffect(() => {
    window.localStorage.setItem(
      SHORT_VIDEO_MAKING_STARTS_STORAGE_KEY,
      JSON.stringify(videoMakingStartedAtByShortId)
    );
  }, [videoMakingStartedAtByShortId]);

  const videoMakingStartedAt = isShortVideoBeingRendered
    ? (savedVideoMakingStartedAt ??
      pickOldestRunningSceneRenderQueuedAtMs(shortSceneRenderQueueItems))
    : null;

  return {
    predictedVideoMakingTimeMinutes: predictShortVideoMakingTimeMinutes({
      pastVideoMakingTimes,
      sceneCount
    }),
    videoMakingStartedAt
  };
};
