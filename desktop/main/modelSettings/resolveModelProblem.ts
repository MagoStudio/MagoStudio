import type { ModelOperationResult } from "../../shared/modelSettings";

export const resolveModelProblem = (
  model: ModelOperationResult | undefined,
  mainFile: ModelOperationResult | null | undefined
): ModelOperationResult | null => {
  // Older builds also copied file load results into the model-wide slot.
  if (
    !model ||
    model.details?.action === "load" ||
    !["error", "mismatch", "unsupported"].includes(model.status)
  )
    return null;
  const recordedAt = (result: ModelOperationResult) =>
    Date.parse(String(result.details?.recordedAt)) || 0;
  return mainFile?.status === "success" &&
    recordedAt(mainFile) > recordedAt(model)
    ? null
    : model;
};
