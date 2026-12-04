import {
  ELEVENLABS_MAX_DESCRIPTION_CHARS,
  ELEVENLABS_MIN_DESCRIPTION_CHARS
} from "./voiceDesignDescriptionLimits";

export type VoiceDesignDescriptionLengthProblem = "tooShort" | "tooLong";

export const findVoiceDesignDescriptionLengthProblem = (
  description: string
): VoiceDesignDescriptionLengthProblem | null => {
  const trimmedDescriptionLength = description.trim().length;
  if (trimmedDescriptionLength < ELEVENLABS_MIN_DESCRIPTION_CHARS)
    return "tooShort";
  if (trimmedDescriptionLength > ELEVENLABS_MAX_DESCRIPTION_CHARS)
    return "tooLong";
  return null;
};
