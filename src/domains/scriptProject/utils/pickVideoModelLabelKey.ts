import { SHOT_RENDER_ENGINE_LABEL_KEY_BY_ENGINE } from "../constants";

export const pickVideoModelLabelKey = (engineId: string | null) => {
  if (engineId === null) return null;
  const labelKeyByEngineId: Partial<Record<string, string>> =
    SHOT_RENDER_ENGINE_LABEL_KEY_BY_ENGINE;
  return labelKeyByEngineId[engineId] ?? null;
};
