import { LibraryVoice } from "@schemas/voiceLibrary";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { putPinDesignVoice } from "../api/putPinDesignVoice";

export const usePinDesignVoice = ({
  onPinned
}: {
  onPinned: (pinnedVoice: LibraryVoice) => void;
}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: putPinDesignVoice,
    onSuccess: (pinnedVoice) => {
      queryClient.setQueryData(
        queryKeys.voiceLibrary.voice(pinnedVoice.asset_id),
        pinnedVoice
      );
      onPinned(pinnedVoice);
    }
  });
};
