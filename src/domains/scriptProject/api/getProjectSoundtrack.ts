import {
  ProjectSoundtrack,
  ProjectSoundtrackSchema
} from "@schemas/scriptProject";

import { backendApiClient } from "@/lib/backend-api-client";

import { resolveSoundtrackProjectId } from "./resolveSoundtrackProjectId";

export const getProjectSoundtrack = async (
  projectId: string
): Promise<ProjectSoundtrack> => {
  const cloudProjectId = await resolveSoundtrackProjectId(projectId);
  if (!cloudProjectId) {
    return ProjectSoundtrackSchema.parse({
      gain_db: -12,
      gain_db_min: -30,
      gain_db_max: 0,
      min_duration_s: 3,
      max_duration_s: 600,
      max_prompt_chars: 2000,
      credits: 1
    });
  }
  const response = await backendApiClient.get(
    `/projects/${cloudProjectId}/soundtrack`
  );
  return ProjectSoundtrackSchema.parse(response.data);
};
