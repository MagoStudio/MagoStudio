import {
  ProjectSoundtrack,
  ProjectSoundtrackSchema
} from "@schemas/scriptProject";

import { backendApiClient } from "@/lib/backend-api-client";

import { resolveSoundtrackProjectId } from "./resolveSoundtrackProjectId";

export type PinSoundtrackVersionRequest = {
  projectId: string;
  assetId: string | null;
};

export const putProjectSoundtrackPin = async ({
  projectId,
  assetId
}: PinSoundtrackVersionRequest): Promise<ProjectSoundtrack> => {
  const cloudProjectId = await resolveSoundtrackProjectId(projectId, true);
  const response = await backendApiClient.put(
    `/projects/${cloudProjectId}/soundtrack/pin`,
    { asset_id: assetId }
  );
  return ProjectSoundtrackSchema.parse(response.data);
};
