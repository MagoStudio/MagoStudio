import { MINUTE } from "@constants";
import { useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { getLibraryVoicePreviewUrl } from "../api/getLibraryVoicePreviewUrl";

const SIGNED_PREVIEW_URL_STALE_TIME_MINUTES = 10;

export const useFetchLibraryVoicePreviewUrl = () => {
  const queryClient = useQueryClient();
  return ({
    voiceAssetId,
    providerVoiceId
  }: {
    voiceAssetId: string;
    providerVoiceId: string;
  }) =>
    queryClient.fetchQuery({
      queryKey: queryKeys.voicePreviewUrl.byLibraryVoice(
        voiceAssetId,
        providerVoiceId
      ),
      queryFn: () => getLibraryVoicePreviewUrl(voiceAssetId),
      staleTime: SIGNED_PREVIEW_URL_STALE_TIME_MINUTES * MINUTE
    });
};
