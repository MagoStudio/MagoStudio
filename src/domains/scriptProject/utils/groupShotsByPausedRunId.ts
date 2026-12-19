import { PausedShotRun } from "./collectPausedShotRuns";

export const groupShotsByPausedRunId = <Shot extends { timeline_id: string }>(
  shots: Shot[],
  pausedShotRuns: ReadonlyMap<string, PausedShotRun>
): Map<string, Shot[]> => {
  const shotsByPausedRunId = new Map<string, Shot[]>();

  for (const shot of shots) {
    const pausedShotRun = pausedShotRuns.get(shot.timeline_id);
    if (!pausedShotRun) continue;
    const pausedRunId = pausedShotRun.pausedRun.id;
    shotsByPausedRunId.set(pausedRunId, [
      ...(shotsByPausedRunId.get(pausedRunId) ?? []),
      shot
    ]);
  }

  return shotsByPausedRunId;
};
