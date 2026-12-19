import { LibraryVoice } from "@schemas/voiceLibrary";

import { buildVoiceSignatureFromLibraryVoice } from "./buildVoiceSignatureFromLibraryVoice";

export const listReusableLibraryVoices = (
  libraryVoices: LibraryVoice[]
): LibraryVoice[] =>
  libraryVoices.filter(
    (libraryVoice) => buildVoiceSignatureFromLibraryVoice(libraryVoice) !== null
  );
