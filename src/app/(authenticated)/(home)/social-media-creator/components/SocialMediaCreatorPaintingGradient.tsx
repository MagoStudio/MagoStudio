import { AnimatedGradient } from "@components/AnimatedGradient";
import { readCssColorTokenValues } from "@home/social-media-creator/utils/readCssColorTokenValues";

const BACKGROUND_PAINTING_COLOR_TOKENS = [
  "painting-100",
  "painting-200",
  "painting-300",
  "painting-400",
  "painting-500"
];
const DARKENED_PAINTING_FADE_COLOR_TOKEN = "painting-fade";
const GLOW_RADIUS = 165;
const GLOW_BLUR_PX = 22;

export const SocialMediaCreatorPaintingGradient: React.FC = () => {
  const [fadeColor, ...gradientColors] = readCssColorTokenValues([
    DARKENED_PAINTING_FADE_COLOR_TOKEN,
    ...BACKGROUND_PAINTING_COLOR_TOKENS
  ]);
  return (
    <AnimatedGradient
      gradientColors={gradientColors}
      fadeColor={fadeColor}
      glowRadius={GLOW_RADIUS}
      glowBlurPx={GLOW_BLUR_PX}
    />
  );
};
