import { modelBasename } from "./findFilenameIgnoringCase";
import {
  QWEN38_TEXT_MODEL_FILES,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER,
  MINIMAX_H3_NATIVE_ENCODER
} from "./localModelManifest";
import type { LocalModelType, ModelComponent } from "./modelSettings";

export const MINIMAX_H3_ENCODER_BRIDGE_NODE = "PlatosKeyPatchCLIP";
export const H3_BRIDGE_REQUIREMENTS_MISSING = "H3_BRIDGE_REQUIREMENTS_MISSING";
export const MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_INPUT = "key_file";
export const MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_CATEGORY = "clip_projections";

export { MINIMAX_H3_ENCODER_BRIDGE_ADAPTER };

export const MINIMAX_H3_NATIVE_ENCODER_FILENAME = modelBasename(
  MINIMAX_H3_NATIVE_ENCODER.targetPath
);

export const MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME = modelBasename(
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER.targetPath
);

export const MINIMAX_H3_BRIDGED_ENCODER_FILENAME = modelBasename(
  QWEN38_TEXT_MODEL_FILES["qwen38-27b-w4a8"].targetPath
);

export const isMiniMaxH3EncoderBridgeNeeded = ({
  model,
  role,
  filename
}: {
  model: LocalModelType;
  role: ModelComponent;
  filename: string;
}) =>
  model === "minimax" &&
  role === "encoder" &&
  modelBasename(filename).toLowerCase() ===
    MINIMAX_H3_BRIDGED_ENCODER_FILENAME.toLowerCase();
