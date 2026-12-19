import { Short } from "@schemas/short";

export type ShortStepPrompt =
  | "approveSceneRender"
  | "videoReady"
  | "runFailed"
  | "runPaused";

export const resolveShortStepPrompt = (
  short: Short | undefined
): ShortStepPrompt | undefined => {
  if (!short) return undefined;
  const { status } = short.pipeline;
  if (status === "awaiting_approval") return "approveSceneRender";
  if (status === "failed") return "runFailed";
  if (status === "paused") return "runPaused";
  const hasFinishedVideo = status === "done" && !!short.final?.url;
  if (hasFinishedVideo) return "videoReady";
  return undefined;
};
