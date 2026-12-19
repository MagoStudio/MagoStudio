import { ShortPipeline } from "@schemas/short";

const SCRIPT_RECAST_REFUSED_ERROR =
  "casting a script into it again is disabled";

export const hasShortRunFailedOnScriptRecast = (
  shortPipeline: ShortPipeline | undefined
): boolean =>
  shortPipeline?.status === "failed" &&
  (shortPipeline.error ?? "").includes(SCRIPT_RECAST_REFUSED_ERROR);
