import { VoiceSampleListItem } from "./voiceSampleListItem";

const isVoiceSampleUsableForCloning = (
  sample: Pick<VoiceSampleListItem, "status" | "speakerCount">
) => sample.status === "ready" && sample.speakerCount === 1;

export const sumUsableVoiceSampleSpeechSeconds = (
  samples: Pick<
    VoiceSampleListItem,
    "status" | "speakerCount" | "speechSeconds"
  >[]
) =>
  samples
    .filter(isVoiceSampleUsableForCloning)
    .reduce(
      (totalSeconds, sample) => totalSeconds + (sample.speechSeconds ?? 0),
      0
    );
