import { EnhancedSoundtrackPromptSchema } from "@schemas/scriptProject";

import { backendApiClient } from "@/lib/backend-api-client";
import { isCloudAccountActive } from "@/platform/cloudAccount";
import { getLocalDesktopApi, isLocalApp } from "@/platform/localDesktop";

import { resolveTextModelRoute } from "../../../../desktop/shared/textModelRoute";

import { resolveSoundtrackProjectId } from "./resolveSoundtrackProjectId";

export type EnhanceSoundtrackPromptRequest = {
  projectId: string;
  prompt: string;
  durationSeconds: number | null;
};

export const postProjectSoundtrackEnhancePrompt = async ({
  projectId,
  prompt,
  durationSeconds
}: EnhanceSoundtrackPromptRequest): Promise<string> => {
  if (isLocalApp) {
    const desktop = getLocalDesktopApi();
    const settings = await desktop.comfy.get();
    const route = resolveTextModelRoute({
      provider: settings.textModelProvider,
      isCloudAccountActive: isCloudAccountActive()
    });
    if (route === "local") {
      const result = await desktop.vlm.enhancePrompt({
        version: "soundtrack",
        projectId,
        query: prompt,
        durationSeconds:
          durationSeconds && durationSeconds > 0 ? durationSeconds : undefined
      });
      return result.enhanced_prompt;
    }
  }
  const cloudProjectId = await resolveSoundtrackProjectId(projectId, true);
  const response = await backendApiClient.post(
    `/projects/${cloudProjectId}/soundtrack/enhance-prompt`,
    durationSeconds === null
      ? { prompt }
      : { prompt, duration_s: durationSeconds }
  );
  return EnhancedSoundtrackPromptSchema.parse(response.data).enhanced_prompt;
};
