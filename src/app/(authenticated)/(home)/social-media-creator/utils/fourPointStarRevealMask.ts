const cssPixelsPerInch = 96;
const centimetresPerInch = 2.54;
const cssPixelsPerCentimetre = cssPixelsPerInch / centimetresPerInch;
const starDiameterInCentimetres = 6.5;
const starEdgeBlurInStarRadii = 0.26;
const gaussianBlurFadesOutWithinStandardDeviations = 3;
const maskMarginInStarRadii = 0.05;

const fourPointStarSvgPathInUnitRadius =
  "M0 -1 Q0.16 -0.16 1 0 Q0.16 0.16 0 1 Q-0.16 0.16 -1 0 Q-0.16 -0.16 0 -1Z";

const starRadiusInPixels =
  (starDiameterInCentimetres * cssPixelsPerCentimetre) / 2;
const maskHalfWidthInStarRadii =
  1 +
  starEdgeBlurInStarRadii * gaussianBlurFadesOutWithinStandardDeviations +
  maskMarginInStarRadii;
const maskWidthInStarRadii = maskHalfWidthInStarRadii * 2;
const maskViewBox = `${-maskHalfWidthInStarRadii} ${-maskHalfWidthInStarRadii} ${maskWidthInStarRadii} ${maskWidthInStarRadii}`;

const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${maskViewBox}"><filter id="soft-edge" filterUnits="userSpaceOnUse" x="${-maskHalfWidthInStarRadii}" y="${-maskHalfWidthInStarRadii}" width="${maskWidthInStarRadii}" height="${maskWidthInStarRadii}"><feGaussianBlur stdDeviation="${starEdgeBlurInStarRadii}"/></filter><path fill="black" filter="url(#soft-edge)" d="${fourPointStarSvgPathInUnitRadius}"/></svg>`;

export const fourPointStarRevealMask = {
  maskImage: `url("data:image/svg+xml,${encodeURIComponent(maskSvg)}")`,
  maskWidthInPixels: maskWidthInStarRadii * starRadiusInPixels
};
