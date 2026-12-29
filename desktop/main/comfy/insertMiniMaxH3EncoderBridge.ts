import {
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_INPUT,
  MINIMAX_H3_ENCODER_BRIDGE_NODE
} from "../../shared/minimaxH3EncoderBridge";

import type { ComfyGraph } from "./comfyGraph";

export const insertMiniMaxH3EncoderBridge = (
  graph: ComfyGraph,
  encoderNodeId: string
) => {
  const bridgeNodeId = `${encoderNodeId}-encoder-bridge`;
  for (const node of Object.values(graph))
    for (const [inputName, value] of Object.entries(node.inputs)) {
      const isEncoderOutput =
        Array.isArray(value) && value[0] === encoderNodeId && value[1] === 0;
      if (isEncoderOutput) node.inputs[inputName] = [bridgeNodeId, 0];
    }
  graph[bridgeNodeId] = {
    class_type: MINIMAX_H3_ENCODER_BRIDGE_NODE,
    inputs: {
      clip: [encoderNodeId, 0],
      [MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_INPUT]:
        MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME,
      strength: 1
    }
  };
};
