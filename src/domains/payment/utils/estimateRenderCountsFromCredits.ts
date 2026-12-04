const CREDITS_PER_FIVE_SECOND_720P_VIDEO = 1_000;
const CREDITS_PER_GPT_IMAGE_2_6_IMAGE = 190;
export const SECONDS_PER_ESTIMATED_VIDEO = 5;

export const estimateRenderCountsFromCredits = (
  credits: number
): { videos: number; images: number } => ({
  videos: Math.floor(credits / CREDITS_PER_FIVE_SECOND_720P_VIDEO),
  images: Math.floor(credits / CREDITS_PER_GPT_IMAGE_2_6_IMAGE)
});
