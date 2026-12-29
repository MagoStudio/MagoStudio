import { shotFrameCount } from "../../shared/shotFrameCount";

const isFrameRange = (value: unknown): value is [number, number] =>
  Array.isArray(value) &&
  value.length === 2 &&
  value.every((frame) => typeof frame === "number" && Number.isInteger(frame));

export const toDeliveredFrameRange = (
  registeredFrameRange: unknown,
  deliveredFrameCount: number,
  rates?: { shotFps: unknown; outputFpsMilli: number | null }
): [number, number] | null => {
  if (!isFrameRange(registeredFrameRange)) return null;
  const [firstFrame] = registeredFrameRange;
  const frames =
    rates?.outputFpsMilli && typeof rates.shotFps === "number"
      ? shotFrameCount({
          frameCount: deliveredFrameCount,
          shotFps: rates.shotFps,
          outputFps: rates.outputFpsMilli / 1000
        })
      : deliveredFrameCount;
  return [firstFrame, firstFrame + frames - 1];
};
