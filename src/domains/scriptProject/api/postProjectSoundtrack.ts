import {
  SoundtrackComposeResult,
  SoundtrackComposeResultSchema
} from "@schemas/scriptProject";

import { backendApiClient } from "@/lib/backend-api-client";

import { resolveSoundtrackProjectId } from "./resolveSoundtrackProjectId";

export type ComposeSoundtrackRequest = {
  projectId: string;
  prompt: string;
  durationSeconds: number;
};

export const postProjectSoundtrack = async ({
  projectId,
  prompt,
  durationSeconds
}: ComposeSoundtrackRequest): Promise<SoundtrackComposeResult> => {
  const cloudProjectId = await resolveSoundtrackProjectId(projectId, true);
  const response = await backendApiClient.post(
    `/projects/${cloudProjectId}/soundtrack`,
    { prompt, duration_s: durationSeconds },
    { shouldFailWhenOffline: true }
  );
  return SoundtrackComposeResultSchema.parse(response.data);
};
