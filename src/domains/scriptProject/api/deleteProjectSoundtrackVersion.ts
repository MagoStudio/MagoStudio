import {
  ProjectSoundtrack,
  ProjectSoundtrackSchema
} from "@schemas/scriptProject";

import { backendApiClient } from "@/lib/backend-api-client";

import { resolveSoundtrackProjectId } from "./resolveSoundtrackProjectId";

export type DeleteSoundtrackVersionRequest = {
  projectId: string;
  assetId: string;
};

export const deleteProjectSoundtrackVersion = async ({
  projectId,
  assetId
}: DeleteSoundtrackVersionRequest): Promise<ProjectSoundtrack> => {
  const cloudProjectId = await resolveSoundtrackProjectId(projectId, true);
  const response = await backendApiClient.delete(
    `/projects/${cloudProjectId}/soundtrack/versions/${assetId}`
  );
  return ProjectSoundtrackSchema.parse(response.data);
};
