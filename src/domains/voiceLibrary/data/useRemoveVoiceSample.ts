import { LibraryVoice } from "@schemas/voiceLibrary";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { deleteVoiceSample } from "../api/deleteVoiceSample";

export const useRemoveVoiceSample = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteVoiceSample,
    onSuccess: ({ readiness }, { voiceAssetId, sampleAssetId }) => {
      queryClient.setQueryData<LibraryVoice>(
        queryKeys.voiceLibrary.voice(voiceAssetId),
        (voice) =>
          voice && {
            ...voice,
            samples: (voice.samples ?? []).filter(
              (sample) => sample.asset_id !== sampleAssetId
            ),
            readiness: readiness ?? voice.readiness
          }
      );
    }
  });
};
