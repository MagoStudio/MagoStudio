import { configuredMiniMaxSpeedup } from "../../shared/minimaxH3Speedups";
import type { ModelComponentDefinition } from "../../shared/modelSettings";

const DIFFUSION_MODEL_LOADERS = ["UNETLoader", "UnetLoaderGGUF"];

export const selectComfyLoaderForModelFile = ({
  component,
  filename,
  pddFilename
}: {
  component: Pick<ModelComponentDefinition, "role" | "loader">;
  filename: string;
  pddFilename?: string;
}): string => {
  const isDiffusionModel = DIFFUSION_MODEL_LOADERS.includes(component.loader);
  if (
    component.role === "lora" &&
    configuredMiniMaxSpeedup(filename, pddFilename) === "pdd_acc_8_step"
  )
    return "MiniMaxH3PDDAccApply";
  if (component.role === "lora" && component.loader === "MiniMaxH3PDDAccApply")
    return "LoraLoaderModelOnly";
  if (!isDiffusionModel) return component.loader;
  return filename.toLowerCase().endsWith(".gguf")
    ? "UnetLoaderGGUF"
    : "UNETLoader";
};
