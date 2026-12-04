import { CutShot } from "@schemas/scriptProject";

import {
  FAILED_RENDER_STATUSES,
  hasShotRenderFailed
} from "./summariseShotRenderState";

export const findShotRenderFailureReason = (
  cutShot: CutShot | undefined
): string | null => {
  if (!hasShotRenderFailed(cutShot)) return null;

  const newestFailedVersion = (cutShot?.versions ?? []).findLast((version) =>
    FAILED_RENDER_STATUSES.has(version.status.toLowerCase())
  );
  const rejectedReason = newestFailedVersion?.rejected_reason?.trim();
  return rejectedReason ? rejectedReason : null;
};
