import { ShotGenerateResult } from "@schemas/scriptProject";

import { STORYBOARD_READING_SKIP_REASONS } from "../constants";

type ShotIdentity = {
  timeline_id: string;
  sequence_id: number | null;
};

export const resolveSceneTimelineIdsAwaitingStoryboardReading = (
  dryRun: Pick<ShotGenerateResult, "skipped"> | undefined,
  shots: ShotIdentity[]
): Set<string> => {
  const awaitingEntries = (dryRun?.skipped ?? []).filter((entry) =>
    STORYBOARD_READING_SKIP_REASONS.has(entry.reason)
  );
  const awaitingTimelineIds = new Set(
    awaitingEntries
      .map((entry) => entry.timeline_id)
      .filter((timelineId): timelineId is string => !!timelineId)
  );
  const awaitingSequenceIdsWithoutTimelineId = new Set(
    awaitingEntries
      .filter((entry) => !entry.timeline_id)
      .map((entry) => entry.sequence_id)
  );
  for (const shot of shots) {
    const isShotNamedOnlyBySequenceId =
      shot.sequence_id !== null &&
      awaitingSequenceIdsWithoutTimelineId.has(shot.sequence_id);
    if (isShotNamedOnlyBySequenceId) awaitingTimelineIds.add(shot.timeline_id);
  }
  return awaitingTimelineIds;
};
