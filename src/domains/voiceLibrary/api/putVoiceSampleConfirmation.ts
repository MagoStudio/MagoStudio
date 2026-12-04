import {
  VoiceCloneReadinessSchema,
  VoiceSampleSchema
} from "@schemas/voiceLibrary";
import { z } from "zod";

import { backendApiClient } from "@/lib/backend-api-client";

const ConfirmedVoiceSampleSchema = z.object({
  sample: VoiceSampleSchema,
  readiness: VoiceCloneReadinessSchema.nullable().optional()
});

export type ConfirmedVoiceSample = z.infer<typeof ConfirmedVoiceSampleSchema>;

export const putVoiceSampleConfirmation = async ({
  voiceAssetId,
  sampleAssetId
}: {
  voiceAssetId: string;
  sampleAssetId: string;
}): Promise<ConfirmedVoiceSample> => {
  const response = await backendApiClient.put(
    `/voices/${voiceAssetId}/samples/${sampleAssetId}`
  );
  return ConfirmedVoiceSampleSchema.parse(response.data);
};
