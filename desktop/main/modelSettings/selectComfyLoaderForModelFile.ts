import { configuredMiniMaxSpeedup } from "../../shared/minimaxH3Speedups";
import type {
  ModelComponentDefinition,
  ModelRuntime
} from "../../shared/modelSettings";

export const selectComfyLoaderForModelFile = ({
  component,
  filename,
  pddFilename,
  runtime
}: {
  component: Pick<ModelComponentDefinition, "role" | "loader">;
  filename: string;
  pddFilename?: string;
  runtime: ModelRuntime;
}): string => {
  const isComfyMainModel = component.role === "main" && runtime === "comfy";
  if (
    component.role === "lora" &&
    configuredMiniMaxSpeedup(filename, pddFilename) === "pdd_acc_8_step"
  )
    return "MiniMaxH3PDDAccApply";
  if (component.role === "lora" && component.loader === "MiniMaxH3PDDAccApply")
    return "LoraLoaderModelOnly";
  if (!isComfyMainModel) return component.loader;
  return filename.toLowerCase().endsWith(".gguf")
    ? "UnetLoaderGGUF"
    : "UNETLoader";
};
