import { BulkRendersRun } from "@schemas/bulkRendersRun";

import { isBulkRendersRunStatusTerminal } from "./isBulkRendersRunStatusTerminal";
import { isListableBulkRendersRun } from "./isListableBulkRendersRun";

export const hasUnfinishedBulkRendersRun = (runs: BulkRendersRun[]): boolean =>
  runs
    .filter(isListableBulkRendersRun)
    .some((run) => !isBulkRendersRunStatusTerminal(run.status));
