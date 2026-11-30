import {
  MINIMAX_H3_SPEEDUPS,
  type MiniMaxH3Speedup
} from "../../shared/minimaxH3Speedups";

import type { ComfyGraph } from "./comfyGraph";

export const applyMiniMaxH3Speedup = (
  graph: ComfyGraph,
  preset: MiniMaxH3Speedup,
  filename: string = MINIMAX_H3_SPEEDUPS[preset].filename
) => {
  const { steps } = MINIMAX_H3_SPEEDUPS[preset];
  if (preset === "pdd_acc_8_step") {
    const shiftedModel = graph["10"].inputs.model;
    graph["3"].inputs.model = ["1", 0];
    graph["2"] = {
      class_type: "MiniMaxH3PDDAccApply",
      inputs: {
        model: shiftedModel,
        pdd_file: filename,
        nfe: String(steps),
        lora_strength: 1,
        head_strength: 1,
        on_off_grid: "error",
        partition_check: "warn"
      }
    };
    graph["10"].inputs.model = ["2", 0];
    graph["13"].inputs.sigmas = ["2", 1];
    delete graph["12"];
  } else {
    graph["2"].inputs.lora_name = filename;
    const sampler = graph["12"] ?? graph["9"];
    sampler.inputs.steps = steps;
  }
  return graph;
};
