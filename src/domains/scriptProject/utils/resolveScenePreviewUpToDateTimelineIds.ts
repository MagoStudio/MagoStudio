import { ShotGenerateResult } from "@schemas/scriptProject";

import {
  SKIP_REASON_ALREADY_RENDERED,
  SKIP_REASON_RENDER_IN_PROGRESS
} from "../constants";

const SCENE_PREVIEW_UP_TO_DATE_SKIP_REASONS = new Set([
  SKIP_REASON_ALREADY_RENDERED,
  SKIP_REASON_RENDER_IN_PROGRESS
]);

type ShotIdentity = {
  timeline_id: string;
  sequence_id: number | null;
};

export const resolveScenePreviewUpToDateTimelineIds = (
  scenePreviewDryRun: Pick<ShotGenerateResult, "skipped"> | undefined,
  shots: ShotIdentity[]
): Set<string> => {
  const upToDateEntries = (scenePreviewDryRun?.skipped ?? []).filter((entry) =>
    SCENE_PREVIEW_UP_TO_DATE_SKIP_REASONS.has(entry.reason)
  );
  const upToDateTimelineIds = new Set(
    upToDateEntries
      .map((entry) => entry.timeline_id)
      .filter((timelineId): timelineId is string => !!timelineId)
  );
  const upToDateSequenceIdsWithoutTimelineId = new Set(
    upToDateEntries
      .filter((entry) => !entry.timeline_id)
      .map((entry) => entry.sequence_id)
  );
  for (const shot of shots) {
    const isShotNamedOnlyBySequenceId =
      shot.sequence_id !== null &&
      upToDateSequenceIdsWithoutTimelineId.has(shot.sequence_id);
    if (isShotNamedOnlyBySequenceId) upToDateTimelineIds.add(shot.timeline_id);
  }
  return upToDateTimelineIds;
};
