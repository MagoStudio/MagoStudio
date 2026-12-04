import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { postCloneVoiceDraft } from "../api/postCloneVoiceDraft";

export const useCreateCloneVoiceDraft = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postCloneVoiceDraft,
    onSuccess: (draftVoice) => {
      queryClient.setQueryData(
        queryKeys.voiceLibrary.voice(draftVoice.asset_id),
        draftVoice
      );
    }
  });
};
