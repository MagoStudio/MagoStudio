import { SheetImage } from "@schemas/scriptProject";

const MIN_WIDE_ENVIRONMENT_ASPECT_RATIO = 2;

const wasRenderedAsWideEnvironment = (image: SheetImage): boolean =>
  image.render_spec?.environment_reference === "wide";

const hasWideEnvironmentImageSize = (image: SheetImage): boolean => {
  const [widthPx, heightPx] = image.size ?? [];
  if (!widthPx || !heightPx) return false;
  return widthPx / heightPx >= MIN_WIDE_ENVIRONMENT_ASPECT_RATIO;
};

export const isWideEnvironmentVersion = (image: SheetImage): boolean =>
  wasRenderedAsWideEnvironment(image) || hasWideEnvironmentImageSize(image);
