import type { InputTrackFrameBounds } from "../types";

const FRAME_EPSILON = 1e-8;

export const snapWholeSecondFrameRange = (
  [start, end]: [number, number],
  { firstFrame, endFrameExclusive }: InputTrackFrameBounds,
  fps: number,
  minSeconds: number,
  maxSeconds: number,
  edit: "start" | "end" | "move" = "end"
): [number, number] => {
  const availableFrames = endFrameExclusive - firstFrame;
  const minimumFrames = minSeconds * fps;
  if (availableFrames + FRAME_EPSILON < minimumFrames)
    return [
      firstFrame,
      firstFrame + Math.max(0, Math.floor(availableFrames) - 1)
    ];

  const latestStart = (seconds: number) =>
    Math.floor(endFrameExclusive - seconds * fps + FRAME_EPSILON);
  const movingStart = edit === "start";
  const fixedStart = Math.min(
    latestStart(minSeconds),
    Math.max(start, firstFrame)
  );
  const fixedEnd = Math.max(
    firstFrame + Math.ceil(minimumFrames) - 1,
    Math.min(end, Math.ceil(endFrameExclusive) - 1)
  );
  const framesAtAnchor = movingStart
    ? Math.min(fixedEnd + 1, endFrameExclusive) - firstFrame
    : endFrameExclusive - fixedStart;
  const requestedFrames = movingStart
    ? fixedEnd - start + 1
    : end - (edit === "move" ? start : fixedStart) + 1;
  const maximumFrames = edit === "move" ? availableFrames : framesAtAnchor;
  const seconds = Math.min(
    Math.floor((maximumFrames + FRAME_EPSILON) / fps),
    Math.max(minSeconds, Math.floor(maxSeconds)),
    Math.max(minSeconds, Math.round(requestedFrames / fps))
  );
  const length = Math.ceil(seconds * fps) - 1;
  const preferredStart = movingStart ? fixedEnd - length : fixedStart;
  const newStart = Math.min(preferredStart, latestStart(seconds));
  return [newStart, newStart + length];
};
