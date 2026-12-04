import { VoiceSampleSchema } from "@schemas/voiceLibrary";
import { z } from "zod";

import { backendApiClient } from "@/lib/backend-api-client";

const ReservedVoiceSampleSchema = z.object({
  sample: VoiceSampleSchema,
  upload_url: z.string()
});

export type ReservedVoiceSample = z.infer<typeof ReservedVoiceSampleSchema>;

export const postVoiceSample = async ({
  voiceAssetId,
  fileName,
  contentType
}: {
  voiceAssetId: string;
  fileName: string;
  contentType: string;
}): Promise<ReservedVoiceSample> => {
  const response = await backendApiClient.post(
    `/voices/${voiceAssetId}/samples`,
    { file_name: fileName, content_type: contentType }
  );
  return ReservedVoiceSampleSchema.parse(response.data);
};
