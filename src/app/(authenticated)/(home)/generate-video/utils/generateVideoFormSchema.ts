import { z } from "zod";

import {
  GENERATE_VIDEO_ASPECT_RATIO_IDS,
  GENERATE_VIDEO_DEFAULT_SECONDS,
  GENERATE_VIDEO_SHORTEST_MODEL_MINIMUM_SECONDS,
  GENERATE_VIDEO_MAX_SECONDS,
  GENERATE_VIDEO_MODELS,
  GENERATE_VIDEO_RESOLUTION_IDS
} from "../constants";

export const generateVideoResolutionSchema = z
  .string()
  .toLowerCase()
  .pipe(z.enum(GENERATE_VIDEO_RESOLUTION_IDS));

export const generateVideoFormSchema = z.object({
  model: z.enum(GENERATE_VIDEO_MODELS),
  prompt: z.string().trim().min(1),
  resolution: generateVideoResolutionSchema,
  durationSeconds: z
    .number()
    .int()
    .min(GENERATE_VIDEO_SHORTEST_MODEL_MINIMUM_SECONDS)
    .max(GENERATE_VIDEO_MAX_SECONDS),
  aspectRatio: z.enum(GENERATE_VIDEO_ASPECT_RATIO_IDS),
  isSafetyOn: z.boolean(),
  isDraftModeOn: z.boolean(),
  isHappyWanPrimeSelected: z.boolean()
});

export type GenerateVideoFormValues = z.infer<typeof generateVideoFormSchema>;

import { isLocalApp } from "@/platform/localDesktop";
import { isCloudRenderAvailable } from "@/platform/renderTarget";

export const GENERATE_VIDEO_FORM_DEFAULT_VALUES: GenerateVideoFormValues = {
  model:
    isLocalApp && !isCloudRenderAvailable()
      ? "minimax_h3_local"
      : GENERATE_VIDEO_MODELS[0],
  prompt: "",
  resolution: "480p",
  durationSeconds: GENERATE_VIDEO_DEFAULT_SECONDS,
  aspectRatio: "9:16",
  isSafetyOn: true,
  isDraftModeOn: false,
  isHappyWanPrimeSelected: false
};
