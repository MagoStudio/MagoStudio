import { isVoiceSampleSpokenByMoreThanOnePerson } from "./isVoiceSampleSpokenByMoreThanOnePerson";
import { sumUsableVoiceSampleSpeechSeconds } from "./sumUsableVoiceSampleSpeechSeconds";
import { VOICE_CLONE_MIN_SPEECH_SECONDS } from "./voiceCloneLimits";
import { VoiceSampleListItem } from "./voiceSampleListItem";

export const isVoiceCloneAllowedFromSamples = ({
  samples,
  isConsentGiven
}: {
  samples: Pick<
    VoiceSampleListItem,
    "status" | "speakerCount" | "speechSeconds"
  >[];
  isConsentGiven: boolean;
}) => {
  const isEverySampleReady = samples.every(
    (sample) => sample.status === "ready"
  );
  const isAnySampleSpokenByMoreThanOnePerson = samples.some(
    isVoiceSampleSpokenByMoreThanOnePerson
  );
  const hasEnoughSpeech =
    sumUsableVoiceSampleSpeechSeconds(samples) >=
    VOICE_CLONE_MIN_SPEECH_SECONDS;

  return (
    isConsentGiven &&
    isEverySampleReady &&
    !isAnySampleSpokenByMoreThanOnePerson &&
    hasEnoughSpeech
  );
};
