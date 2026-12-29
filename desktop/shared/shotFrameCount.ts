export const shotFrameCount = ({
  frameCount,
  outputFps,
  shotFps
}: {
  frameCount: number;
  outputFps: number;
  shotFps: number;
}): number => {
  const shotRate = Math.round(shotFps * 1000);
  const outputRate = Math.round(outputFps * 1000);
  if (!(shotRate > 0 && outputRate > 0)) return frameCount;
  return Math.ceil((frameCount * shotRate) / outputRate);
};
