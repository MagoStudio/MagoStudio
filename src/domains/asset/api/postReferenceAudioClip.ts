import { backendCloudApi } from "@domains/cloud/backendCloudApi";
import { ensureCloudMirrorOfLocalProject } from "@domains/cloud/ensureCloudMirrorOfLocalProject";
import { isCloudProject } from "@domains/shot/utils/isCloudProject";
import { ReferenceAudioClipAssetSchema } from "@schemas/referenceAudioClip";
import { z } from "zod";

import { backendApiClient } from "@/lib/backend-api-client";
import { isLocalApp } from "@/platform/localDesktop";

const ReservedReferenceAudioClipSchema = z.object({
  asset: ReferenceAudioClipAssetSchema,
  s3_url: z.string().min(1)
});

export type ReservedReferenceAudioClip = z.infer<
  typeof ReservedReferenceAudioClipSchema
>;

export const postReferenceAudioClip = async ({
  fileName,
  fileExtension,
  projectId
}: {
  fileName: string;
  fileExtension: string;
  projectId: string;
}): Promise<ReservedReferenceAudioClip> => {
  const response = await backendApiClient.post("/assets/audio/upload", {
    name: fileName,
    ext: fileExtension,
    project_id:
      isLocalApp && !(await isCloudProject(projectId))
        ? await ensureCloudMirrorOfLocalProject(backendCloudApi(), projectId)
        : projectId
  });
  return ReservedReferenceAudioClipSchema.parse(response.data);
};
