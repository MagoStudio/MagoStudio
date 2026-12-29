import { StoriesIdeaSource } from "@hooks/tracking/types";
import {
  CreatedShort,
  CreatedShortSchema,
  ShortMode,
  ShortPromptOverrides,
  ShortRenderSettings
} from "@schemas/short";

import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi } from "@/platform/localDesktop";

export type ShortEngine = "auto" | "seedance" | "minimax";

export type ShortIdeaAnalytics = {
  idea_source: StoriesIdeaSource;
  trend_title: string | null;
  length_seconds: number | null;
};

export const postShort = async ({
  localProjectId,
  localImageModel,
  prompt,
  engine,
  assetIds = [],
  changedRenderSettings = {},
  changedPromptOverrides = {},
  mode,
  analytics
}: {
  localProjectId?: string;
  localImageModel?: string;
  prompt: string;
  mode: ShortMode;
  engine?: ShortEngine;
  assetIds?: string[];
  changedRenderSettings?: Partial<ShortRenderSettings>;
  changedPromptOverrides?: ShortPromptOverrides;
  analytics?: ShortIdeaAnalytics;
}): Promise<CreatedShort> => {
  if (localProjectId) {
    return CreatedShortSchema.parse(
      await getLocalDesktopApi().scriptProjects.story({
        action: "start",
        projectId: localProjectId,
        prompt,
        mode,
        assetIds,
        settings: changedRenderSettings,
        prompts: changedPromptOverrides,
        imageModel: localImageModel ?? "qwen_image_2512_local"
      })
    );
  }
  const hasChangedPromptOverrides =
    Object.keys(changedPromptOverrides).length > 0;
  const response = await backendApiClient.post("/shorts", {
    prompt,
    mode,
    engine,
    analytics,
    ...(assetIds.length > 0 ? { asset_ids: assetIds } : {}),
    ...changedRenderSettings,
    ...(hasChangedPromptOverrides
      ? { prompt_overrides: changedPromptOverrides }
      : {})
  });
  return CreatedShortSchema.parse(response.data);
};
