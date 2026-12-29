import { AgentActivityInHistory } from "./recordAgentActivityInHistory";

const pickOngoingVideoGenerationEntry = (
  activityHistoryEntries: AgentActivityInHistory[]
) => {
  const latestEntry = activityHistoryEntries.at(-1);
  if (latestEntry?.activity === "generatingVideo") return latestEntry;
  const entryBeforeLatest = activityHistoryEntries.slice(0, -1).at(-1);
  const areGeneratedScenesBeingCombined =
    latestEntry?.activity === "combiningScenes" &&
    entryBeforeLatest?.activity === "generatingVideo";
  return areGeneratedScenesBeingCombined ? entryBeforeLatest : undefined;
};

export const pickLiveStatusLineTimerStartedAt = ({
  activityHistoryEntries,
  isLatestActivityShownLive,
  videoMakingStartedAt
}: {
  activityHistoryEntries: AgentActivityInHistory[];
  isLatestActivityShownLive: boolean;
  videoMakingStartedAt: number | null;
}): number | null => {
  if (!isLatestActivityShownLive) return videoMakingStartedAt;
  const latestEntry = activityHistoryEntries.at(-1);
  if (latestEntry?.activity === "writingScript")
    return videoMakingStartedAt ?? latestEntry.activityStartedAt;
  const videoGenerationEntry = pickOngoingVideoGenerationEntry(
    activityHistoryEntries
  );
  if (!videoGenerationEntry) return videoMakingStartedAt;
  if (videoMakingStartedAt === null)
    return videoGenerationEntry.activityStartedAt;
  return Math.min(videoGenerationEntry.activityStartedAt, videoMakingStartedAt);
};
