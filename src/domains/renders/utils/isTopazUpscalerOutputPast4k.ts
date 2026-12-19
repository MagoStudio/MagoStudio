const TOPAZ_MAX_OUTPUT_SHORT_EDGE_PX = 2160;
const TOPAZ_MAX_OUTPUT_LONG_EDGE_PX = 4096;

export const isTopazUpscalerOutputPast4k = ({
  sourceWidth,
  sourceHeight,
  upscaleFactor
}: {
  sourceWidth: number | undefined;
  sourceHeight: number | undefined;
  upscaleFactor: number;
}): boolean => {
  if (!sourceWidth || !sourceHeight) return false;

  const outputWidth = Math.round(sourceWidth * upscaleFactor);
  const outputHeight = Math.round(sourceHeight * upscaleFactor);

  return (
    Math.min(outputWidth, outputHeight) > TOPAZ_MAX_OUTPUT_SHORT_EDGE_PX ||
    Math.max(outputWidth, outputHeight) > TOPAZ_MAX_OUTPUT_LONG_EDGE_PX
  );
};
