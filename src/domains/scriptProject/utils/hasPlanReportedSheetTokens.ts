import { BulkRendersRunStep } from "@schemas/bulkRendersRun";

import { SHEET_BATCH_SUBMIT_TOOL_NAME } from "./collectInProgressSheetTokens";

export const hasPlanReportedSheetTokens = (
  steps: BulkRendersRunStep[] | undefined
): boolean =>
  (steps ?? []).some(
    (step) =>
      step.tool_name === SHEET_BATCH_SUBMIT_TOOL_NAME && step.result !== null
  );
