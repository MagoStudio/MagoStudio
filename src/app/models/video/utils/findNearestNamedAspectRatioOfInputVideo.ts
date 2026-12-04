const NAMED_ASPECT_RATIOS = ["21:9", "16:9", "4:3", "1:1", "3:4", "9:16"];

const toWidthOverHeight = (namedAspectRatio: string): number => {
  const [width, height] = namedAspectRatio.split(":").map(Number);
  return width / height;
};

const distanceOnLogScale = (first: number, second: number): number =>
  Math.abs(Math.log(first) - Math.log(second));

export const findNearestNamedAspectRatioOfInputVideo = ({
  inputVideoWidth,
  inputVideoHeight
}: {
  inputVideoWidth?: number;
  inputVideoHeight?: number;
}): string | undefined => {
  const isInputVideoSizeKnown =
    !!inputVideoWidth &&
    !!inputVideoHeight &&
    inputVideoWidth > 0 &&
    inputVideoHeight > 0;
  if (!isInputVideoSizeKnown) return undefined;

  const inputVideoWidthOverHeight = inputVideoWidth / inputVideoHeight;
  return NAMED_ASPECT_RATIOS.reduce((nearest, candidate) =>
    distanceOnLogScale(
      toWidthOverHeight(candidate),
      inputVideoWidthOverHeight
    ) <
    distanceOnLogScale(toWidthOverHeight(nearest), inputVideoWidthOverHeight)
      ? candidate
      : nearest
  );
};
