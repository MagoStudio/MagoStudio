import { findFilenameIgnoringCase } from "../../shared/findFilenameIgnoringCase";
import {
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_CATEGORY,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_INPUT,
  MINIMAX_H3_ENCODER_BRIDGE_NODE
} from "../../shared/minimaxH3EncoderBridge";
import type { RecommendedModelFile } from "../../shared/modelSettings";
import { comboChoices } from "../comfy/comboChoices";

export const readMiniMaxH3EncoderBridgeAdapter = ({
  comfyNodes,
  filesByCategory
}: {
  comfyNodes: Record<string, unknown>;
  filesByCategory: Record<string, string[]>;
}): RecommendedModelFile => {
  const bridgeNode = comfyNodes[MINIMAX_H3_ENCODER_BRIDGE_NODE];
  const installedFilename = findFilenameIgnoringCase(
    bridgeNode
      ? comboChoices(bridgeNode, MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_INPUT)
      : (filesByCategory[MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_CATEGORY] ?? []),
    MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME
  );
  return {
    filename: installedFilename ?? MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME,
    isInstalled: installedFilename !== undefined,
    setupDownloadName: MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME,
    sourceUrl: MINIMAX_H3_ENCODER_BRIDGE_ADAPTER.url
  };
};
