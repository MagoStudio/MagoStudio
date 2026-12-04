import { VoiceSignature } from "@schemas/scriptProject";
import { LibraryVoice } from "@schemas/voiceLibrary";

const LIBRARY_VOICE_PROVIDER = "elevenlabs";

export const buildVoiceSignatureFromLibraryVoice = (
  libraryVoice: LibraryVoice
): VoiceSignature | null =>
  libraryVoice.voice_id
    ? {
        provider: LIBRARY_VOICE_PROVIDER,
        voice_id: libraryVoice.voice_id,
        library_voice_asset_id: libraryVoice.asset_id,
        name: libraryVoice.name,
        preview_url: null
      }
    : null;
