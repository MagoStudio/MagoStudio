import { ShotGenerateResult } from "@schemas/scriptProject";

import { STORYBOARD_READING_SKIP_REASONS } from "../constants";

export const isAnySceneAwaitingStoryboardReading = (
  dryRun: Pick<ShotGenerateResult, "skipped"> | undefined
): boolean =>
  (dryRun?.skipped ?? []).some((entry) =>
    STORYBOARD_READING_SKIP_REASONS.has(entry.reason)
  );
