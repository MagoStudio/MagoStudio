import { useMutation } from "@tanstack/react-query";

import {
  EnhanceSoundtrackPromptRequest,
  postProjectSoundtrackEnhancePrompt
} from "../api/postProjectSoundtrackEnhancePrompt";

export const useEnhanceSoundtrackPrompt = () =>
  useMutation({
    mutationFn: (request: EnhanceSoundtrackPromptRequest) =>
      postProjectSoundtrackEnhancePrompt(request)
  });
