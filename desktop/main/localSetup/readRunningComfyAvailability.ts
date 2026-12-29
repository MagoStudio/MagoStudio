import path from "node:path";

import { findFilenameIgnoringCase } from "../../shared/findFilenameIgnoringCase";
import { LOCAL_MODEL_DEFINITIONS } from "../../shared/localModelDefinitions";
import {
  MINIMAX_H3_ENCODER_BRIDGE_NODE,
  MINIMAX_H3_NATIVE_ENCODER_FILENAME,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_INPUT
} from "../../shared/minimaxH3EncoderBridge";
import { asRecord } from "../comfy/asRecord";
import { comboChoices } from "../comfy/comboChoices";
import { normalizeComfyEndpoint } from "../comfy/normalizeComfyEndpoint";
import { readConfiguredGguf } from "../modelSettings/modelRuntimeHooks";
import { prepareModelRequirements } from "../modelSettings/prepareModelRequirements";

import type { ModelGroupItem } from "./listModelGroupItems";

const REQUEST_TIMEOUT_MS = 5_000;

const NODE_PACK_NODES: Record<string, string[]> = {
  "comfyui-h3-text-encoders": [MINIMAX_H3_ENCODER_BRIDGE_NODE],
  "comfyui_simple_qwen3-vl-gguf": ["SimpleQwenVLggufV2"],
  "comfyui-kjnodes": ["MiniMaxChunkFeedForward"],
  "comfyui-videohelpersuite": ["VHS_LoadVideo"],
  "comfyui-gguf": ["UnetLoaderGGUF"],
  "comfyui-crossviewwarp": ["CrossViewWarp"]
};

const MODEL_LOADERS: Record<string, [string, string]> = {
  diffusion_models: ["UNETLoader", "unet_name"],
  unet: ["UnetLoaderGGUF", "unet_name"],
  text_encoders: ["CLIPLoader", "clip_name"],
  clip_projections: [
    MINIMAX_H3_ENCODER_BRIDGE_NODE,
    MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_INPUT
  ],
  vae: ["VAELoader", "vae_name"],
  latent_upscale_models: ["LatentUpscaleModelLoader", "model_name"],
  loras: ["LoraLoaderModelOnly", "lora_name"],
  geometry_estimation: ["LoadMoGeModel", "model_name"]
};

const basename = (name: string): string =>
  name.split(/[\\/]/).at(-1)!.toLowerCase();

export type RunningComfyAvailability = (
  item: ModelGroupItem,
  groupId?: string
) => boolean;

// Availability belongs to the configured server. Item paths remain installation
// destinations, and runtime observations must never become managed-install hashes.
export const readRunningComfyAvailability = async (
  endpoint: string,
  textVariant = "qwen38-27b-w4a8"
): Promise<RunningComfyAvailability | null> => {
  try {
    const normalized = normalizeComfyEndpoint(endpoint);
    const configuredFiles = new Map<
      string,
      { node: string; input: string; filename: string }
    >();
    let needsBridge = true;
    const configuredLoaders = new Map<string, Set<string>>();
    for (const definition of LOCAL_MODEL_DEFINITIONS) {
      if (!definition.wizardGroup) continue;
      for (const variant of definition.variants) {
        if (definition.id === "text" && variant.id !== textVariant) continue;
        const prepared = await prepareModelRequirements(
          normalized,
          {
            nodes: [],
            files: variant.components.map((component) => ({
              node: component.loader,
              input: component.input,
              filename:
                definition.id === "minimax" && component.role === "encoder"
                  ? MINIMAX_H3_NATIVE_ENCODER_FILENAME
                  : component.filename
            }))
          },
          true
        );
        prepared.files.forEach((file, index) => {
          const component = variant.components[index];
          const itemKey = `${definition.wizardGroup}:${component.filename}`;
          if (definition.id === "minimax" && component.role === "encoder") {
            needsBridge = prepared.encoderBridgeAdapterFiles.length > 0;
            const adapter = prepared.encoderBridgeAdapterFiles[0];
            if (adapter)
              configuredFiles.set(
                "minimal:" + MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME,
                adapter
              );
          }
          configuredFiles.set(itemKey, file);
        });
        configuredLoaders.set(
          definition.wizardGroup,
          new Set(prepared.files.map((file) => file.node))
        );
      }
    }
    const getJson = async (route: string): Promise<unknown> => {
      const response = await fetch(`${normalized}${route}`, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      });
      if (!response.ok)
        throw new Error(
          `ComfyUI inventory request failed (${response.status})`
        );
      return response.json();
    };
    const nodeNames = [
      ...new Set([
        ...Object.values(NODE_PACK_NODES)
          .flat()
          .filter(
            (name) =>
              name !== "SimpleQwenVLggufV2" || textVariant !== "qwen38-27b-w4a8"
          ),
        ...Object.values(MODEL_LOADERS).map(([node]) => node),
        ...[...configuredFiles.values()].map((file) => file.node)
      ])
    ];
    const entries = await Promise.all(
      nodeNames.map(async (name) => {
        const info = asRecord(
          await getJson(`/object_info/${encodeURIComponent(name)}`)
        );
        if (!info) throw new Error("Invalid ComfyUI node inventory");
        return [name, info[name]] as const;
      })
    );
    const nodes = Object.fromEntries(entries);
    const configuredGguf = await readConfiguredGguf(normalized, textVariant);
    const ggufFiles =
      textVariant === "qwen38-27b-w4a8"
        ? []
        : await getJson("/models/clip_gguf").catch(() => []);

    return (item, groupId) => {
      if (item.kind === "node-pack") {
        if (
          item.name.toLowerCase() === "comfyui_simple_qwen3-vl-gguf" &&
          configuredGguf?.isPackageInstalled === false
        )
          return false;
        if (
          !needsBridge &&
          item.name.toLowerCase() === "comfyui-h3-text-encoders"
        )
          return true;
        const loaders = groupId ? configuredLoaders.get(groupId) : undefined;
        if (
          item.name.toLowerCase() === "comfyui-gguf" &&
          loaders &&
          !loaders.has("UnetLoaderGGUF")
        )
          return [...loaders].every((loader) => !!asRecord(nodes[loader]));
        const requiredNodes = NODE_PACK_NODES[item.name.toLowerCase()];
        return (
          requiredNodes !== undefined &&
          requiredNodes.every((name) => !!asRecord(nodes[name]))
        );
      }
      const itemKey = `${groupId}:${item.name}`;
      if (
        !needsBridge &&
        item.name === MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME
      )
        return true;
      const selected = configuredFiles.get(itemKey);
      if (selected?.node === "SimpleQwenVLggufV2" && Array.isArray(ggufFiles))
        return (
          !!(
            configuredGguf?.path &&
            configuredGguf.filename === selected.filename
          ) ||
          !!findFilenameIgnoringCase(
            ggufFiles.filter(
              (file): file is string => typeof file === "string"
            ),
            selected.filename
          )
        );
      if (selected)
        return !!findFilenameIgnoringCase(
          comboChoices(nodes[selected.node], selected.input),
          selected.filename
        );
      const loader =
        MODEL_LOADERS[path.basename(path.dirname(item.absolutePath))];
      return (
        loader !== undefined &&
        comboChoices(nodes[loader[0]], loader[1]).some(
          (name) => basename(name) === basename(item.name)
        )
      );
    };
  } catch {
    return null;
  }
};
