import {
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_INPUT,
  MINIMAX_H3_ENCODER_BRIDGE_NODE
} from "../../shared/minimaxH3EncoderBridge";
import type { ComfyGraph } from "../comfy/comfyGraph";

import { prepareModelGraph } from "./modelRuntimeHooks";

export const prepareModelRequirements = async (
  endpoint: string,
  requirements: {
    nodes: string[];
    files: Array<{ node: string; input: string; filename: string }>;
  },
  preserveSpeedup = false
) => {
  const graph: ComfyGraph = Object.fromEntries([
    ...requirements.files.map((file, index) => [
      `file-${index}`,
      { class_type: file.node, inputs: { [file.input]: file.filename } }
    ]),
    ...requirements.nodes.map((node, index) => [
      `node-${index}`,
      { class_type: node, inputs: {} }
    ])
  ]);
  const prepared = await prepareModelGraph(endpoint, graph, preserveSpeedup);
  const files = requirements.files.map((file, index) => {
    const preparedLoader = prepared[`file-${index}`];
    const input =
      preparedLoader.class_type === "MiniMaxH3PDDAccApply"
        ? "pdd_file"
        : file.input;
    return {
      node: preparedLoader.class_type,
      input,
      filename: String(preparedLoader.inputs[input])
    };
  });
  const replacements = new Map(
    requirements.files.map((file, index) => [file.node, files[index].node])
  );
  const encoderBridgeAdapterFiles = Object.values(prepared)
    .filter((node) => node.class_type === MINIMAX_H3_ENCODER_BRIDGE_NODE)
    .map((node) => ({
      node: node.class_type,
      input: MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_INPUT,
      filename: String(node.inputs[MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_INPUT])
    }));
  return {
    files,
    encoderBridgeAdapterFiles,
    nodes: [
      ...new Set([
        ...requirements.nodes.map(
          (node, index) =>
            replacements.get(node) ?? prepared[`node-${index}`].class_type
        ),
        ...encoderBridgeAdapterFiles.map((file) => file.node)
      ])
    ]
  };
};
