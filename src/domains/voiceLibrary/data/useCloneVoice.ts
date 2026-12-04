import { LibraryVoice } from "@schemas/voiceLibrary";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { postCloneVoice } from "../api/postCloneVoice";
import { putVoiceConsent } from "../api/putVoiceConsent";

const recordConsentAndCloneVoice = async ({
  voiceAssetId
}: {
  voiceAssetId: string;
}) => {
  await putVoiceConsent({ voiceAssetId });
  return postCloneVoice({ voiceAssetId });
};

export const useCloneVoice = ({
  onCloned
}: {
  onCloned: (clonedVoice: LibraryVoice) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: recordConsentAndCloneVoice,
    onSuccess: (clonedVoice) => {
      queryClient.setQueryData(
        queryKeys.voiceLibrary.voice(clonedVoice.asset_id),
        clonedVoice
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.voiceLibrary.all
      });
      onCloned(clonedVoice);
    }
  });
};
