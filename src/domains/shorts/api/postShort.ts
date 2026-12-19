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

export const postShort = async ({
  localProjectId,
  localImageModel,
  prompt,
  engine,
  assetIds = [],
  changedRenderSettings = {},
  changedPromptOverrides = {},
  mode
}: {
  localProjectId?: string;
  localImageModel?: string;
  prompt: string;
  mode: ShortMode;
  engine?: ShortEngine;
  assetIds?: string[];
  changedRenderSettings?: Partial<ShortRenderSettings>;
  changedPromptOverrides?: ShortPromptOverrides;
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
    ...(assetIds.length > 0 ? { asset_ids: assetIds } : {}),
    ...changedRenderSettings,
    ...(hasChangedPromptOverrides
      ? { prompt_overrides: changedPromptOverrides }
      : {})
  });
  return CreatedShortSchema.parse(response.data);
};
