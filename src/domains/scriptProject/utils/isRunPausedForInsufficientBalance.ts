import { isPlanPausedForInsufficientBalance } from "@domains/plan/utils/isPlanPausedForInsufficientBalance";
import { BulkRendersRun } from "@schemas/bulkRendersRun";

const readErrorField = (
  error: unknown,
  field: "message" | "reason"
): string | undefined => {
  if (typeof error !== "object" || error === null) return undefined;
  if (!(field in error)) return undefined;
  const value = (error as Record<string, unknown>)[field];
  return typeof value === "string" ? value : undefined;
};

export const isRunPausedForInsufficientBalance = (
  run: Pick<BulkRendersRun, "status" | "error">
): boolean => {
  if (run.status !== "PAUSED") return false;
  return isPlanPausedForInsufficientBalance({
    status: "PAUSED",
    error: {
      message: readErrorField(run.error, "message") ?? "",
      reason: readErrorField(run.error, "reason")
    }
  });
};
