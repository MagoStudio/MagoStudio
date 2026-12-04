import { LibraryVoice, LibraryVoiceSchema } from "@schemas/voiceLibrary";

import { backendApiClient } from "@/lib/backend-api-client";

export const postCloneVoiceDraft = async ({
  name
}: {
  name: string;
}): Promise<LibraryVoice> => {
  const response = await backendApiClient.post("/voices", {
    mode: "clone",
    name
  });
  return LibraryVoiceSchema.parse(response.data);
};
