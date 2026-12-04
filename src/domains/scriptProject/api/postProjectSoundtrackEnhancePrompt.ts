import { EnhancedSoundtrackPromptSchema } from "@schemas/scriptProject";

import { backendApiClient } from "@/lib/backend-api-client";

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
  const cloudProjectId = await resolveSoundtrackProjectId(projectId, true);
  const response = await backendApiClient.post(
    `/projects/${cloudProjectId}/soundtrack/enhance-prompt`,
    durationSeconds === null
      ? { prompt }
      : { prompt, duration_s: durationSeconds }
  );
  return EnhancedSoundtrackPromptSchema.parse(response.data).enhanced_prompt;
};
