import {
  AgentActivityInHistory,
  ShownAgentActivity
} from "./recordAgentActivityInHistory";

const ACTIVITIES_AFTER_THE_PICTURES: ShownAgentActivity[] = [
  "generatingVideo",
  "combiningScenes",
  "upscalingVideo"
];

export const splitShortActivitiesByGate = (
  finishedActivities: AgentActivityInHistory[]
) => {
  const findPositionAfterLatest = (activity: ShownAgentActivity) =>
    finishedActivities.findLastIndex(
      (finishedActivity) => finishedActivity.activity === activity
    ) + 1;
  const storyCardPosition = findPositionAfterLatest("writingStory");
  const scriptCardPosition = Math.max(
    storyCardPosition,
    findPositionAfterLatest("writingScript")
  );
  const firstVideoActivityPosition = finishedActivities.findIndex(
    (finishedActivity, activityPosition) =>
      activityPosition >= scriptCardPosition &&
      ACTIVITIES_AFTER_THE_PICTURES.includes(finishedActivity.activity)
  );
  const picturesPosition =
    firstVideoActivityPosition === -1
      ? finishedActivities.length
      : firstVideoActivityPosition;

  return {
    storyActivities: finishedActivities.slice(0, storyCardPosition),
    scriptActivities: finishedActivities.slice(
      storyCardPosition,
      scriptCardPosition
    ),
    pictureActivities: finishedActivities.slice(
      scriptCardPosition,
      picturesPosition
    ),
    videoActivities: finishedActivities.slice(picturesPosition)
  };
};
