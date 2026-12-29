import { expect, it } from "vitest";

import { getPlaybackFrame } from "./getPlaybackFrame";

it("keeps the cursor on the video through the last Shot frame and the native loop", () => {
  const frame = (seconds: number) =>
    getPlaybackFrame({ seconds, fps: 30, start: 12, end: 166 });
  expect(frame(4.96)).toBe(160);
  expect(frame(5.15)).toBe(166);
  expect(frame(5.167)).toBe(166);
  expect(frame(0)).toBe(12);
});
