import {
  ShortCropAspect,
  ShortFinalResolution,
  ShortRenderAspect,
  ShortRenderResolution,
  ShortRenderSettings
} from "@schemas/short";

export const DEFAULT_SHORT_RENDER_SETTINGS: ShortRenderSettings = {
  render_aspect: "9:16",
  render_resolution: "480p",
  crop_aspect: null,
  final_resolution: "720p"
};

export const SHORT_RENDER_ASPECT_OPTIONS: ShortRenderAspect[] = [
  "4:3",
  "3:4",
  "9:16",
  "16:9",
  "1:1"
];

export const SHORT_RENDER_RESOLUTION_OPTIONS: ShortRenderResolution[] = [
  "480p",
  "720p"
];

export const SHORT_CROP_ASPECT_OPTIONS: ShortCropAspect[] = ["9:16", null];

export const SHORT_FINAL_RESOLUTION_OPTIONS: ShortFinalResolution[] = [
  "720p",
  "1080p",
  null
];

export const CHAT_PROMPT_PLACEHOLDERS = ["{story_rules}", "{state}"] as const;
export type ChatPromptPlaceholder = (typeof CHAT_PROMPT_PLACEHOLDERS)[number];
