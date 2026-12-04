import { findGenerateVideoMaxSecondsForModel } from "./findGenerateVideoMaxSecondsForModel";
import { GenerateVideoFormValues } from "./generateVideoFormSchema";

export const resolveGenerateVideoDurationSecondsForModel = ({
  model,
  durationSeconds
}: Pick<GenerateVideoFormValues, "model" | "durationSeconds">): number =>
  Math.min(durationSeconds, findGenerateVideoMaxSecondsForModel(model));
