import { ReferenceAudioClipAssetSchema } from "@schemas/referenceAudioClip";
import { HttpStatusCode, isAxiosError } from "axios";
import { z } from "zod";

import { backendApiClient } from "@/lib/backend-api-client";

const ReferenceAudioClipResponseSchema = z.object({
  asset: ReferenceAudioClipAssetSchema,
  s3_url: z.string().min(1)
});

export type FetchedReferenceAudioClip =
  | { isFileOnStorage: false }
  | {
      isFileOnStorage: true;
      asset: z.infer<typeof ReferenceAudioClipAssetSchema>;
      playableUrl: string;
    };

export const getReferenceAudioClip = async (
  assetId: string
): Promise<FetchedReferenceAudioClip> => {
  try {
    const response = await backendApiClient.get(`/assets/${assetId}`);
    const { asset, s3_url } = ReferenceAudioClipResponseSchema.parse(
      response.data
    );
    return { isFileOnStorage: true, asset, playableUrl: s3_url };
  } catch (err) {
    const isFileNotYetOnStorage =
      isAxiosError(err) &&
      err.response?.status === HttpStatusCode.PreconditionFailed;
    if (isFileNotYetOnStorage) return { isFileOnStorage: false };
    throw err;
  }
};
