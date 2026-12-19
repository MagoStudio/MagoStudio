import { GPT_IMAGE_2_6_CREDITS_PER_IMAGE } from "@home/components/Navbar/Img2ImgModalV2/schemas/gptImage26.schema";

import {
  WIDE_ENVIRONMENT_RENDER_MODEL,
  WIDE_ENVIRONMENT_OUTPUT_SIZE
} from "../../../../desktop/shared/sheetRenderModels";
import { SheetRenderModel } from "../constants";

/** Mirrors the backend's per-image prices. Every reference
 * sheet is one image, and each model tiers that price by the run's `output_size` — which is what
 * the sheet render is submitted at, so the tier is knowable here.
 *
 * Verified against the backend on 2026-09-09. */

/** 1536 x 1536. */
const SEEDREAM_5_PRO_T2I_LOW_TIER_MAX_PIXELS = 2359296;
const SEEDREAM_5_PRO_T2I_LOW_TIER_CREDITS = 60;
const SEEDREAM_5_PRO_T2I_HIGH_TIER_CREDITS = 120;

/** This model takes a size class rather than pixels, and the backend snaps the long edge to
 * whichever of these edges is closest — so the boundaries sit at the midpoints between them,
 * not at the edges themselves. */
const NANOBANANA_2_T2I_CREDITS_BY_RESOLUTION_EDGE = [
  { edgePx: 512, credits: 92 },
  { edgePx: 1024, credits: 122 },
  { edgePx: 2048, credits: 183 },
  { edgePx: 4096, credits: 243 }
] as const;

const estimateNanobanana2T2iCredits = (longEdgePx: number): number =>
  NANOBANANA_2_T2I_CREDITS_BY_RESOLUTION_EDGE.reduce((closest, candidate) =>
    Math.abs(candidate.edgePx - longEdgePx) <
    Math.abs(closest.edgePx - longEdgePx)
      ? candidate
      : closest
  ).credits;

export const estimateSheetImageCredits = (
  selectedModel: SheetRenderModel,
  outputSize: [number, number],
  wideEnvironment = false
): number => {
  const renderModel = wideEnvironment
    ? WIDE_ENVIRONMENT_RENDER_MODEL
    : selectedModel;
  const [widthPx, heightPx] = wideEnvironment
    ? WIDE_ENVIRONMENT_OUTPUT_SIZE
    : outputSize;
  const totalPixels = widthPx * heightPx;

  if (renderModel === "gpt_image_2_5_azure_t2i") return 0;

  if (renderModel === "gpt_image_2_6_t2i") {
    return GPT_IMAGE_2_6_CREDITS_PER_IMAGE;
  }

  if (renderModel === "seedream_5_pro_t2i") {
    return totalPixels <= SEEDREAM_5_PRO_T2I_LOW_TIER_MAX_PIXELS
      ? SEEDREAM_5_PRO_T2I_LOW_TIER_CREDITS
      : SEEDREAM_5_PRO_T2I_HIGH_TIER_CREDITS;
  }

  return estimateNanobanana2T2iCredits(Math.max(widthPx, heightPx));
};
