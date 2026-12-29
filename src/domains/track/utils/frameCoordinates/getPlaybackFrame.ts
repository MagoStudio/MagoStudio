import { toSourceFrame } from "./toSourceFrame";

export const getPlaybackFrame = ({
  seconds,
  fps,
  start,
  end
}: {
  seconds: number;
  fps: number;
  start: number;
  end: number;
}) =>
  Math.min(
    end,
    toSourceFrame({ outputFrame: Math.floor(seconds * fps), offset: start })
  );
