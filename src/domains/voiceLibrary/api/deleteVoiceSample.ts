import { VoiceCloneReadinessSchema } from "@schemas/voiceLibrary";
import { z } from "zod";

import { backendApiClient } from "@/lib/backend-api-client";

const RemovedVoiceSampleSchema = z.object({
  readiness: VoiceCloneReadinessSchema.nullable().optional()
});

export const deleteVoiceSample = async ({
  voiceAssetId,
  sampleAssetId
}: {
  voiceAssetId: string;
  sampleAssetId: string;
}) => {
  const response = await backendApiClient.delete(
    `/voices/${voiceAssetId}/samples/${sampleAssetId}`
  );
  return RemovedVoiceSampleSchema.parse(response.data);
};
