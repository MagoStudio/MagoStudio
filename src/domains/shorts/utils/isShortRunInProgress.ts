import type { ShortPipeline } from "@schemas/short";

export const isShortRunInProgress = (
  shortPipeline: Pick<ShortPipeline, "status"> | undefined
) => shortPipeline?.status === "running";
