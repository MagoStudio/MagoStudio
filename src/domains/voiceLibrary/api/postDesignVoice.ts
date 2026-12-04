import {
  VoiceDesignStarted,
  VoiceDesignStartedSchema
} from "@schemas/voiceLibrary";

import { backendApiClient } from "@/lib/backend-api-client";

type VoiceDesignRequest = {
  description: string;
  text: string | null;
  enhance: boolean;
};

export type PostDesignVoiceParams =
  | { voiceAssetId: string; request: VoiceDesignRequest }
  | {
      voiceAssetId: null;
      name: string;
      characterLayerId: string;
      request: VoiceDesignRequest;
    };

export const postDesignVoice = async (
  params: PostDesignVoiceParams
): Promise<VoiceDesignStarted> => {
  const response =
    params.voiceAssetId === null
      ? await backendApiClient.post("/voices", {
          mode: "design",
          name: params.name,
          character_layer_id: params.characterLayerId,
          ...params.request
        })
      : await backendApiClient.post(
          `/voices/${params.voiceAssetId}/design/versions`,
          params.request
        );
  return VoiceDesignStartedSchema.parse(response.data);
};
