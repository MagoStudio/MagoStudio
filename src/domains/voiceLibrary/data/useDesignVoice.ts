import { LibraryVoice, VoiceDesignStarted } from "@schemas/voiceLibrary";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { postDesignVoice } from "../api/postDesignVoice";

const withStartedVersion = (
  cachedVoice: LibraryVoice | undefined,
  started: VoiceDesignStarted
): LibraryVoice => {
  const voice = cachedVoice ?? started.voice;
  const design = voice.design ?? { versions: [] };
  const isVersionListed = design.versions.some(
    (version) => version.asset_id === started.version.asset_id
  );
  if (isVersionListed) return voice;
  return {
    ...voice,
    design: {
      ...design,
      versions: [...design.versions, { ...started.version, previews: [] }]
    }
  };
};

export const useDesignVoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postDesignVoice,
    onSuccess: (started) => {
      const voiceQueryKey = queryKeys.voiceLibrary.voice(
        started.voice.asset_id
      );
      queryClient.setQueryData<LibraryVoice>(voiceQueryKey, (voice) =>
        withStartedVersion(voice, started)
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.voiceLibrary.all
      });
    }
  });
};
