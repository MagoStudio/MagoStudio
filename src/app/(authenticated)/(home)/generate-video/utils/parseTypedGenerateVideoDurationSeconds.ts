import { findGenerateVideoMaxSecondsForModel } from "./findGenerateVideoMaxSecondsForModel";
import { findGenerateVideoMinSecondsForModel } from "./findGenerateVideoMinSecondsForModel";
import { GenerateVideoFormValues } from "./generateVideoFormSchema";

export const parseTypedGenerateVideoDurationSeconds = ({
  typedSeconds,
  model
}: {
  typedSeconds: number;
  model: GenerateVideoFormValues["model"];
}): number | undefined => {
  const typedWholeSeconds = Math.round(typedSeconds);
  const isTypedDurationWithinModelRange =
    typedWholeSeconds >= findGenerateVideoMinSecondsForModel(model) &&
    typedWholeSeconds <= findGenerateVideoMaxSecondsForModel(model);
  return isTypedDurationWithinModelRange ? typedWholeSeconds : undefined;
};
