import { skipToken, useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { getLibraryVoice } from "../api/getLibraryVoice";

const DESIGN_POLL_INTERVAL_MS = 2500;

export const useLibraryVoice = (voiceAssetId: string | null) =>
  useQuery({
    queryKey: queryKeys.voiceLibrary.voice(voiceAssetId ?? ""),
    queryFn: voiceAssetId ? () => getLibraryVoice(voiceAssetId) : skipToken,
    refetchInterval: (query) =>
      query.state.data?.design?.versions.some(
        (version) => version.status === "pending"
      )
        ? DESIGN_POLL_INTERVAL_MS
        : false
  });
