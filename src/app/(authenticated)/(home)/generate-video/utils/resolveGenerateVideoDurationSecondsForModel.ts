import { findGenerateVideoMaxSecondsForModel } from "./findGenerateVideoMaxSecondsForModel";
import { findGenerateVideoMinSecondsForModel } from "./findGenerateVideoMinSecondsForModel";
import { GenerateVideoFormValues } from "./generateVideoFormSchema";

export const resolveGenerateVideoDurationSecondsForModel = ({
  model,
  durationSeconds
}: Pick<GenerateVideoFormValues, "model" | "durationSeconds">): number =>
  Math.max(
    findGenerateVideoMinSecondsForModel(model),
    Math.min(durationSeconds, findGenerateVideoMaxSecondsForModel(model))
  );
