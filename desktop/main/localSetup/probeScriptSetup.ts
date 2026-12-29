/* oxlint-disable eslint/no-magic-numbers -- graph dimensions are probe placeholders */
import type {
  ComfySettings,
  ScriptSetupRequirement,
  ScriptSetupStatus
} from "../../shared/contracts";
import { findFilenameIgnoringCase } from "../../shared/findFilenameIgnoringCase";
import { isNodeRequirementMet } from "../../shared/isNodeRequirementMet";
import {
  MINIMAX_H3_NATIVE_ENCODER,
  QWEN38_TEXT_MODEL_FILES,
  pikaH3FlexTurboLoraUrl
} from "../../shared/localModelManifest";
import {
  MINIMAX_H3_BRIDGED_ENCODER_FILENAME,
  MINIMAX_H3_ENCODER_BRIDGE_NODE
} from "../../shared/minimaxH3EncoderBridge";
import {
  LEGACY_H3_SPEEDUP_DOWNLOADS,
  MINIMAX_H3_SPEEDUPS,
  MINIMAX_H3_SPEEDUP_IDS,
  isDeprecatedH3Speedup
} from "../../shared/minimaxH3Speedups";
import {
  MINIMAX_H3_DRAFT_STEPS,
  MINIMAX_H3_HD_STEPS,
  MINIMAX_H3_STEP_LORAS,
  MINIMAX_H3_TURBO_STEPS,
  type MiniMaxH3StepLoraSteps
} from "../../shared/minimaxH3StepLoras";
import { REQUIRED_COMFYUI_VERSION } from "../../shared/requiredComfyVersion";
import { asRecord } from "../comfy/asRecord";
import { ComfyClient } from "../comfy/ComfyClient";
import { LTX_TILED_SAMPLER_CLASS } from "../imageRenders/comfyLtxUpscaleClient";
import {
  readConfiguredGguf,
  readMiniMaxSpeedupBinding
} from "../modelSettings/modelRuntimeHooks";
import { prepareSetupModelFiles } from "../modelSettings/prepareSetupModelFiles";
import {
  buildMiniMaxH3Graph,
  LOCAL_SCRIPT_MODEL_FILES as files
} from "../scriptProjects/comfyScriptProjectClient";

import { applyRequiredComfyVersion } from "./applyRequiredComfyVersion";
import { MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_MODEL_FILE } from "./minimaxH3EncoderBridgeAdapterModelFile";
import { MINIMAX_H3_VFX_LORA_FILES } from "./minimaxH3VfxLoraFiles";
import { optionalScriptSetups } from "./optionalScriptSetups";
import { addSetupDestinations, inferSetupFolders } from "./setupDestinations";

const defaultSettings = {
  vlmBackend: "qwen3-vl-2b-gguf",
  scriptTextModel: "qwen38-27b-w4a8"
} as const;
type SetupSettings = Pick<ComfySettings, "vlmBackend" | "scriptTextModel">;

const CORE_URL = "https://github.com/Comfy-Org/ComfyUI";
const NODE_URLS: Record<string, string> = {
  [LTX_TILED_SAMPLER_CLASS]: "https://github.com/MagoStudio/ComfyUI-MagoNodes",
  UnetLoaderGGUF: "https://github.com/city96/ComfyUI-GGUF",
  MagoQwen3VLLoader: "https://github.com/MagoStudio/ComfyUI-MagoNodes",
  MagoQwen3VLCaption: "https://github.com/MagoStudio/ComfyUI-MagoNodes",
  SimpleQwenVLggufV2: "https://github.com/KLL535/ComfyUI_Simple_Qwen3-VL-gguf",
  MiniMaxH3PDDAccApply:
    "https://github.com/Jalen-Brunson/ComfyUI-MiniMax-H3-PDD-Acc",
  CrossViewWarp: "https://github.com/cseti007/ComfyUI-CrossViewWarp",
  [MINIMAX_H3_ENCODER_BRIDGE_NODE]:
    "https://github.com/alisson-anjos/ComfyUI-H3-Text-Encoders",
  MiniMaxChunkFeedForward: "https://github.com/kijai/ComfyUI-KJNodes",
  VHS_LoadVideo: "https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite"
};
const MODEL_ROOT = "https://huggingface.co/Comfy-Org/MiniMax-H3/resolve/main";
export type ModelFile = {
  inventoryFilename?: string;
  alternatives?: readonly string[];
  name: string;
  node: string;
  input: string;
  folder: string;
  url?: string;
  sha256?: string;
};
const stepLoraFile = (steps: MiniMaxH3StepLoraSteps): ModelFile => ({
  name: MINIMAX_H3_STEP_LORAS[steps].loraFile,
  node: "LoraLoaderModelOnly",
  input: "lora_name",
  folder: "loras",
  url: pikaH3FlexTurboLoraUrl(MINIMAX_H3_STEP_LORAS[steps].loraFile),
  sha256: MINIMAX_H3_STEP_LORAS[steps].loraFileSha256
});
export const SCRIPT_SETUP_MODEL_FILES: ModelFile[] = [
  {
    name: files.videoUnet,
    node: "UNETLoader",
    input: "unet_name",
    folder: "diffusion_models"
  },
  {
    name: files.videoClipVanilla,
    url: MINIMAX_H3_NATIVE_ENCODER.url,
    sha256: MINIMAX_H3_NATIVE_ENCODER.sha256,
    node: "CLIPLoader",
    input: "clip_name",
    folder: "text_encoders"
  },
  { name: files.videoVae, node: "VAELoader", input: "vae_name", folder: "vae" },
  { name: files.audioVae, node: "VAELoader", input: "vae_name", folder: "vae" },
  stepLoraFile(MINIMAX_H3_HD_STEPS)
];
const optionalStepLoraFiles: ModelFile[] = [
  stepLoraFile(MINIMAX_H3_DRAFT_STEPS),
  stepLoraFile(MINIMAX_H3_TURBO_STEPS)
];

const nodeNames = () => [
  ...new Set([
    ...Object.values(
      buildMiniMaxH3Graph({
        prompt: "",
        width: 512,
        height: 512,
        length: 124,
        steps: MINIMAX_H3_HD_STEPS,
        noiseSeed: 0,
        referenceInputs: {}
      })
    ).map((node) => node.class_type),
    "LoadImage",
    "VHS_LoadVideo"
  ])
];

const choices = (node: Record<string, unknown>, name: string): string[] => {
  const input = asRecord(node.input);
  for (const group of ["required", "optional"]) {
    const definition = asRecord(input?.[group])?.[name];
    if (!Array.isArray(definition)) continue;
    const options = Array.isArray(definition[0])
      ? definition[0]
      : asRecord(definition[1])?.options;
    if (Array.isArray(options))
      return options.filter(
        (value): value is string => typeof value === "string"
      );
  }
  return [];
};
export const evaluateScriptSetup = (
  info: Record<string, unknown>,
  settings: SetupSettings = defaultSettings,
  templates = {
    models: SCRIPT_SETUP_MODEL_FILES,
    nodes: nodeNames(),
    optional: optionalScriptSetups(settings)
  }
): ScriptSetupStatus => {
  const nodeRequirement = (name: string): ScriptSetupRequirement => ({
    name,
    url: NODE_URLS[name] ?? CORE_URL,
    status: asRecord(info[name])?.probeError
      ? "unknown"
      : asRecord(info[name])
        ? "installed"
        : "missing"
  });
  const modelRequirement = (
    file: (typeof SCRIPT_SETUP_MODEL_FILES)[number]
  ): ScriptSetupRequirement => {
    const node = asRecord(info[file.node]);
    const isEncoderBridgeNodeMissing =
      file.node === MINIMAX_H3_ENCODER_BRIDGE_NODE && !node;
    return {
      name: file.name,
      folder: `models/${file.folder}/`,
      url: file.url ?? `${MODEL_ROOT}/${file.folder}/${file.name}`,
      ...(file.sha256 ? { downloadSha256: file.sha256 } : {}),
      status: isEncoderBridgeNodeMissing
        ? "missing"
        : !node || node.probeError
          ? "unknown"
          : [
                file.inventoryFilename ?? file.name,
                ...(file.alternatives ?? [])
              ].some((wanted) =>
                findFilenameIgnoringCase(choices(node, file.input), wanted)
              )
            ? "installed"
            : "missing"
    };
  };
  const nodes = templates.nodes.map(nodeRequirement);
  const models = templates.models.map(modelRequirement);
  return {
    ready: [...nodes, ...models].every((item) => item.status === "installed"),
    nodes,
    models,
    optional: templates.optional.map((group) => ({
      id: group.id,
      title: group.title,
      requirements: [
        ...group.nodes.map(nodeRequirement),
        ...group.files.map(modelRequirement)
      ]
    })),
    legacySpeedups: [
      nodeRequirement("MiniMaxH3PDDAccApply"),
      ...MINIMAX_H3_SPEEDUP_IDS.filter(isDeprecatedH3Speedup).map((id) => {
        const pdd = id === "pdd_acc_8_step";
        const node = pdd ? "MiniMaxH3PDDAccApply" : "LoraLoaderModelOnly";
        const filename = MINIMAX_H3_SPEEDUPS[id].filename;
        const file = modelRequirement({
          name: filename,
          node,
          input: pdd ? "pdd_file" : "lora_name",
          ...LEGACY_H3_SPEEDUP_DOWNLOADS.get(filename),
          folder: pdd ? "pdd_acc" : "loras"
        });
        return !info[node] ? { ...file, status: "missing" as const } : file;
      })
    ],
    encoderBridge: [
      nodeRequirement(MINIMAX_H3_ENCODER_BRIDGE_NODE),
      modelRequirement(MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_MODEL_FILE),
      modelRequirement({
        name: MINIMAX_H3_BRIDGED_ENCODER_FILENAME,
        node: "CLIPLoader",
        input: "clip_name",
        folder: "text_encoders",
        url: QWEN38_TEXT_MODEL_FILES["qwen38-27b-w4a8"].url,
        sha256: QWEN38_TEXT_MODEL_FILES["qwen38-27b-w4a8"].sha256
      })
    ],
    optionalStepLoras: optionalStepLoraFiles.map(modelRequirement),
    vfxLoras: MINIMAX_H3_VFX_LORA_FILES.map(modelRequirement)
  };
};

export const probeScriptSetup = async (
  endpoint: string,
  settings: SetupSettings = defaultSettings
): Promise<ScriptSetupStatus> => {
  const client = new ComfyClient(endpoint);
  const [core, optional] = await Promise.all([
    prepareSetupModelFiles(endpoint, SCRIPT_SETUP_MODEL_FILES, nodeNames()),
    Promise.all(
      optionalScriptSetups(settings).map(async (group) => ({
        ...group,
        ...(await prepareSetupModelFiles(endpoint, group.files, group.nodes))
      }))
    )
  ]);
  const names = core.nodes;
  const entries = await Promise.all(
    names.map(async (name) => {
      const info = await client.getJson(
        `/object_info/${encodeURIComponent(name)}`
      );
      return [name, info[name]] as const;
    })
  );
  const info: Record<string, unknown> = Object.fromEntries(entries);
  const optionalNames = [
    ...new Set([
      "MiniMaxH3PDDAccApply",
      MINIMAX_H3_ENCODER_BRIDGE_NODE,
      ...optional.flatMap((group) => [
        ...group.nodes,
        ...group.files.map((file) => file.node)
      ])
    ])
  ].filter((name) => !names.includes(name));
  await Promise.all(
    optionalNames.map(async (name) => {
      try {
        const result = await client.getJson(
          "/object_info/" + encodeURIComponent(name)
        );
        info[name] = result[name];
      } catch {
        info[name] = { probeError: true };
      }
    })
  );
  const [stats, inventory] = await Promise.all([
    client.getJson("/system_stats").catch(() => null),
    client
      .request("/experiment/models", { method: "GET" })
      .then((response) => response.json())
      .catch(() => null)
  ]);
  if (
    settings.scriptTextModel !== "qwen38-27b-w4a8" &&
    info.SimpleQwenVLggufV2
  ) {
    const configured = await readConfiguredGguf(
      endpoint,
      settings.scriptTextModel
    );
    const files = await client.getJson("/models/clip_gguf").catch(() => null);
    const folder = inferSetupFolders(stats, inventory).categories.clip_gguf;
    if (configured?.isPackageInstalled === false)
      delete info.SimpleQwenVLggufV2;
    else if (configured?.path)
      info.SimpleQwenVLggufV2 = {
        input: { required: { model_path: [[configured.filename]] } }
      };
    else if (Array.isArray(files) && folder?.length)
      info.SimpleQwenVLggufV2 = {
        input: { required: { model_path: [files] } }
      };
    else info.SimpleQwenVLggufV2 = { probeError: true };
  }
  const result = addSetupDestinations(
    applyRequiredComfyVersion(
      evaluateScriptSetup(info, settings, {
        models: core.files,
        nodes: core.nodes,
        optional
      }),
      stats,
      REQUIRED_COMFYUI_VERSION
    ),
    stats,
    inventory
  );
  const binding = await readMiniMaxSpeedupBinding(endpoint);
  result.defaultSpeedup = binding?.preset ?? "pika_flex_8_step";
  if (binding) {
    const pdd = binding.preset === "pdd_acc_8_step";
    const loader = asRecord(
      info[pdd ? "MiniMaxH3PDDAccApply" : "LoraLoaderModelOnly"]
    );
    const available = loader
      ? choices(loader, pdd ? "pdd_file" : "lora_name")
      : [];
    result.configuredSpeedup = {
      filename: binding.filename,
      ready:
        !!findFilenameIgnoringCase(available, binding.filename) &&
        result.nodes
          .filter(
            (item) =>
              !pdd ||
              !["BasicScheduler", "LoraLoaderModelOnly"].includes(item.name)
          )
          .every(isNodeRequirementMet) &&
        result.models
          .filter((item) => item.name !== MINIMAX_H3_STEP_LORAS[8].loraFile)
          .every((item) => item.status === "installed")
    };
  }
  return result;
};
