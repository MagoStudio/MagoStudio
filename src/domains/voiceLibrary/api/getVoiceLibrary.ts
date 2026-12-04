import { VoiceLibraryFilterParams } from "@domains/voiceLibrary/utils/toVoiceLibraryFilterParams";
import { LibraryVoiceSchema, StockVoiceSchema } from "@schemas/voiceLibrary";
import { z } from "zod";

import { backendApiClient } from "@/lib/backend-api-client";

const VoiceLibrarySchema = z.object({
  mine: z.array(LibraryVoiceSchema).default([]),
  library: z.array(StockVoiceSchema).default([]),
  library_error: z.string().nullable().optional()
});

export type VoiceLibrary = z.infer<typeof VoiceLibrarySchema>;

export const getVoiceLibrary = async ({
  languageCode,
  filterParams
}: {
  languageCode: string;
  filterParams: VoiceLibraryFilterParams;
}): Promise<VoiceLibrary> => {
  const response = await backendApiClient.get("/voices", {
    params: { language: languageCode, ...filterParams }
  });
  return VoiceLibrarySchema.parse(response.data);
};
