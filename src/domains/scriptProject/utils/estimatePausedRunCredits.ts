import { BulkRendersRunDetail } from "@schemas/bulkRendersRun";
import { SheetGroup } from "@schemas/scriptProject";

import { estimateShotLaunchSpecCredits } from "./estimateShotLaunchSpecCredits";

export const estimatePausedRunCredits = ({
  pausedShotTimelineIds,
  pausedRunInputData,
  sheetGroups
}: {
  pausedShotTimelineIds: string[];
  pausedRunInputData: BulkRendersRunDetail["input_data"];
  sheetGroups: SheetGroup[];
}): number | undefined => {
  const launchedTimelineIds = pausedRunInputData?.timeline_ids ?? [];
  const launchedShots = pausedRunInputData?.shots ?? [];
  let totalCredits = 0;

  for (const pausedShotTimelineId of pausedShotTimelineIds) {
    const shotLaunchSpec =
      launchedShots[launchedTimelineIds.indexOf(pausedShotTimelineId)]
        ?.render_spec?.spec;
    if (!shotLaunchSpec) return undefined;

    const shotCredits = estimateShotLaunchSpecCredits(
      shotLaunchSpec,
      sheetGroups
    );
    if (shotCredits === undefined) return undefined;
    totalCredits += shotCredits;
  }

  return totalCredits;
};
