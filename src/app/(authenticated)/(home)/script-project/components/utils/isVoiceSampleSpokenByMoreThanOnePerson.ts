import { VoiceSampleListItem } from "./voiceSampleListItem";

export const isVoiceSampleSpokenByMoreThanOnePerson = (
  sample: Pick<VoiceSampleListItem, "status" | "speakerCount">
) => sample.status === "ready" && sample.speakerCount > 1;
