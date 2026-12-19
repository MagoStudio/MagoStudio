import type { VoiceSignature } from "@schemas/scriptProject";
import type { LibraryVoice } from "@schemas/voiceLibrary";

import type { VoiceSourceMode } from "../CharacterVoiceDialogContent";

const voiceSourceModeByLibraryVoiceSource: Partial<
  Record<string, VoiceSourceMode>
> = {
  designed: "design",
  cloned: "sample"
};

export const resolveInitialVoiceSourceMode = ({
  savedVoiceSignature,
  savedLibraryVoice,
  characterLayerId,
  hasReusableLibraryVoices,
  isInitialVoiceSourceModeLoading
}: {
  savedVoiceSignature: VoiceSignature | null;
  savedLibraryVoice:
    | Pick<LibraryVoice, "source" | "character_layer_id">
    | null
    | undefined;
  characterLayerId: string;
  hasReusableLibraryVoices: boolean;
  isInitialVoiceSourceModeLoading: boolean;
}): VoiceSourceMode => {
  if (isInitialVoiceSourceModeLoading) return "mine";
  if (!savedVoiceSignature)
    return hasReusableLibraryVoices ? "mine" : "library";
  if (!savedLibraryVoice) return "library";
  const wasSavedVoiceMadeForAnotherCharacter =
    !!savedLibraryVoice.character_layer_id &&
    savedLibraryVoice.character_layer_id !== characterLayerId;
  if (wasSavedVoiceMadeForAnotherCharacter) return "mine";
  return (
    voiceSourceModeByLibraryVoiceSource[savedLibraryVoice.source ?? ""] ??
    "library"
  );
};
