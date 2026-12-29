import { defaultModelPreferences } from "../../shared/defaultModelPreferences";
import { LOCAL_MODEL_DEFINITIONS } from "../../shared/localModelDefinitions";
import {
  MINIMAX_H3_NATIVE_ENCODER_FILENAME,
  isMiniMaxH3EncoderBridgeNeeded
} from "../../shared/minimaxH3EncoderBridge";
import { configuredMiniMaxSpeedup } from "../../shared/minimaxH3Speedups";
import type { EndpointModelSettings } from "../../shared/modelSettings";
import { resolveModelVariant } from "../../shared/resolveModelVariant";
import { applyMiniMaxH3Speedup } from "../comfy/applyMiniMaxH3Speedup";
import type { ComfyGraph } from "../comfy/comfyGraph";
import { insertMiniMaxH3EncoderBridge } from "../comfy/insertMiniMaxH3EncoderBridge";

import { isNodeLoadingForClipType } from "./isNodeLoadingForClipType";
import { matchesWorkflowModel } from "./matchesWorkflowModel";
import { selectComfyLoaderForModelFile } from "./selectComfyLoaderForModelFile";

const VAE_TILE_SIZE = 512;

export const applyModelGraphSettings = (
  graph: ComfyGraph,
  settings: EndpointModelSettings,
  setupTextVariant: string,
  capabilities?: {
    miniMaxAttentionBackend?: string;
    encoderCpu: boolean;
    tiledDecode: boolean;
    tiledDecodeInputs?: Record<string, unknown>;
  },
  preserveSpeedup = false
): ComfyGraph => {
  const result = structuredClone(graph);
  const nodes = Object.values(result);
  // Every local H3 sampler consumes the shifted model, including legacy KSampler.
  // The ComfyUI selector falls back to PyTorch if its INT8 backend is unavailable.
  if (capabilities?.miniMaxAttentionBackend) {
    for (const [id, node] of Object.entries(result)) {
      if (node.class_type !== "MiniMaxH3SigmaShift") continue;
      const model = node.inputs.model;
      if (!Array.isArray(model)) continue;
      const backendId = `${id}-attention`;
      if (result[backendId]) continue;
      result[backendId] = {
        class_type: "ModelAttentionBackend",
        inputs: { model, attention: capabilities.miniMaxAttentionBackend }
      };
      node.inputs.model = [backendId, 0];
    }
  }
  for (const definition of LOCAL_MODEL_DEFINITIONS) {
    const original = definition.variants.find((variant) =>
      variant.components.some(
        (component) =>
          component.role === "main" &&
          nodes.some(
            (node) =>
              isNodeLoadingForClipType(component, node) &&
              matchesWorkflowModel(component, node.inputs[component.input])
          )
      )
    );
    if (!original) continue;
    const preferences =
      settings.models[definition.id] ??
      defaultModelPreferences(definition.defaultVariant);
    const selected = resolveModelVariant(
      definition,
      preferences,
      setupTextVariant,
      original.id
    );
    if (definition.id === "text" && selected.id !== original.id) continue;
    for (const [nodeId, node] of Object.entries(result)) {
      const source = original.components.find(
        (component) =>
          node.class_type === component.loader &&
          isNodeLoadingForClipType(component, node) &&
          matchesWorkflowModel(component, node.inputs[component.input])
      );
      if (!source) continue;
      const replacement = selected.components.find(
        (component) => component.role === source.role
      )!;
      const usesDefaultH3Encoder =
        definition.id === "minimax" &&
        replacement.role === "encoder" &&
        node.inputs[source.input] === MINIMAX_H3_NATIVE_ENCODER_FILENAME;
      const filename =
        preferences.bindings[`${selected.id}:${replacement.role}`] ??
        (selected.id === original.id && !usesDefaultH3Encoder
          ? String(node.inputs[source.input])
          : replacement.filename);
      if (definition.id === "minimax" && replacement.role === "lora") {
        if (preserveSpeedup) continue;
        const speedup = configuredMiniMaxSpeedup(
          filename,
          preferences.miniMaxPddFilename
        );
        if (
          result["2"] === node &&
          result["13"]?.class_type === "SamplerCustomAdvanced"
        ) {
          applyMiniMaxH3Speedup(result, speedup, filename);
          continue;
        }
        if (speedup === "pdd_acc_8_step") {
          node.class_type = "MiniMaxH3PDDAccApply";
          node.inputs = { pdd_file: filename };
          continue;
        }
      }
      node.inputs[replacement.input] = filename;
      node.class_type = selectComfyLoaderForModelFile({
        component: replacement,
        filename
      });
      if (node.class_type === "UnetLoaderGGUF") delete node.inputs.weight_dtype;
      if (node.class_type === "UNETLoader")
        node.inputs.weight_dtype = "default";
      if (replacement.clipType) node.inputs.type = replacement.clipType;
      if (replacement.clipType && preferences.encoderDevice === "cpu") {
        if (!capabilities?.encoderCpu)
          throw new Error(
            "This ComfyUI loader does not advertise CPU text encoding. Check the installation before selecting this device."
          );
        node.inputs.device = "cpu";
      }
      const isEncoderBridgeNeeded = isMiniMaxH3EncoderBridgeNeeded({
        model: definition.id,
        role: replacement.role,
        filename
      });
      if (isEncoderBridgeNeeded) insertMiniMaxH3EncoderBridge(result, nodeId);
    }
    if (selected.steps && selected.id !== original.id)
      for (const node of nodes)
        if (node.class_type === "KSampler") node.inputs.steps = selected.steps;
    if (preferences.tiledDecode) {
      if (!definition.supportsTiledDecode || !capabilities?.tiledDecode)
        throw new Error(
          "Tiled decoding is unavailable in this ComfyUI installation."
        );
      for (const node of nodes)
        if (node.class_type === "VAEDecode") {
          node.class_type = "VAEDecodeTiled";
          node.inputs = { ...capabilities.tiledDecodeInputs, ...node.inputs };
          node.inputs.tile_size = VAE_TILE_SIZE;
          node.inputs.overlap = 64;
        }
    }
  }
  return result;
};
