import { ShortPipeline } from "@schemas/short";

const INSUFFICIENT_BALANCE_PAUSE_MESSAGE = "Insufficient balance";

export const hasShortRunPausedForInsufficientCredits = (
  shortPipeline: ShortPipeline | undefined
): boolean =>
  shortPipeline?.status === "paused" &&
  (shortPipeline.error ?? "").includes(INSUFFICIENT_BALANCE_PAUSE_MESSAGE);
