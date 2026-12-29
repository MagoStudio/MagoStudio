import { execFile } from "node:child_process";
import { readdir, stat, statfs } from "node:fs/promises";
import { cpus, freemem, platform, release, totalmem } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { comfyVersionRequirementName } from "../../shared/comfyVersionRequirementName";
import { defaultModelPreferences } from "../../shared/defaultModelPreferences";
import {
  findFilenameIgnoringCase,
  modelBasename
} from "../../shared/findFilenameIgnoringCase";
import { isComfyVersionAtLeast } from "../../shared/isComfyVersionAtLeast";
import { LOCAL_MODEL_DEFINITIONS } from "../../shared/localModelDefinitions";
import {
  LOCAL_MODEL_BUNDLES,
  type LocalModelFile,
  MINIMAX_H3_NATIVE_ENCODER
} from "../../shared/localModelManifest";
import {
  H3_BRIDGE_REQUIREMENTS_MISSING,
  MINIMAX_H3_BRIDGED_ENCODER_FILENAME,
  MINIMAX_H3_NATIVE_ENCODER_FILENAME,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_CATEGORY,
  MINIMAX_H3_ENCODER_BRIDGE_NODE,
  isMiniMaxH3EncoderBridgeNeeded
} from "../../shared/minimaxH3EncoderBridge";
import {
  LEGACY_H3_SPEEDUP_DOWNLOADS,
  MINIMAX_H3_SPEEDUPS,
  findMiniMaxH3Speedup,
  configuredMiniMaxSpeedup
} from "../../shared/minimaxH3Speedups";
import type {
  EndpointModelSettings,
  GgufLoadOptions,
  ModelPreferences,
  TextLoadSettings,
  ModelCheckRequest,
  ModelComponentDefinition,
  ModelFileChoice,
  ModelOperationResult,
  ModelSettingsMutation,
  ModelSettingsRequest,
  ModelSettingsSnapshot
} from "../../shared/modelSettings";
import { REQUIRED_COMFYUI_VERSION } from "../../shared/requiredComfyVersion";
import { resolveGgufLoadSettings } from "../../shared/resolveGgufLoadSettings";
import { resolveModelVariant } from "../../shared/resolveModelVariant";
import { asRecord } from "../comfy/asRecord";
import { comboChoices } from "../comfy/comboChoices";
import { ComfyClient } from "../comfy/ComfyClient";
import type { ComfyGraph } from "../comfy/comfyGraph";
import { normalizeComfyEndpoint } from "../comfy/normalizeComfyEndpoint";
import { LTX_TILED_SAMPLER_CLASS } from "../imageRenders/comfyLtxUpscaleClient";
import type { LibrarySettings } from "../librarySettings";
import { findComfyPython } from "../localSetup/findComfyPython";
import { hashFile } from "../localSetup/hashFile";
import { probeHardware } from "../localSetup/probeHardware";
import { inferSetupFolders } from "../localSetup/setupDestinations";
import { resolveAppFolder } from "../resolveAppFolder";

import { applyModelGraphSettings } from "./applyModelGraphSettings";
import { dropRetiredVariantPreferences } from "./dropRetiredVariantPreferences";
import { findComfyNodeRequirement } from "./findComfyNodeRequirement";
import { findNewestRecordedResult } from "./findNewestRecordedResult";
import { isNodeLoadingForClipType } from "./isNodeLoadingForClipType";
import { listModelTypeWorkflowNodes } from "./listModelTypeWorkflowNodes";
import { matchesWorkflowModel } from "./matchesWorkflowModel";
import { modelProblemKey } from "./modelProblemKey";
import { ModelSettingsStore, type CachedModelHost } from "./ModelSettingsStore";
import { readLlamaCppPackageInstalled } from "./readLlamaCppPackageInstalled";
import { readMiniMaxH3EncoderBridgeAdapter } from "./readMiniMaxH3EncoderBridgeAdapter";
import {
  hasModelFileCheckSucceeded,
  readModelFileCheckStatus,
  wasRecordedForCurrentFile
} from "./readModelFileCheckStatus";
import { repairGpuRuntime } from "./repairGpuRuntime";
import { repairLlamaRuntime } from "./repairLlamaRuntime";
import { resolveModelProblem } from "./resolveModelProblem";
import { runModelProbe } from "./runModelProbe";
import { selectComfyLoaderForModelFile } from "./selectComfyLoaderForModelFile";
import { summarizeLatestFileCheck } from "./summarizeLatestFileCheck";

const QWEN_TRANSFORMER_LAYERS = 64;
const ALL_GPU_LAYERS = -1;
const BYTES_RESERVED_PER_CONTEXT_TOKEN = 32768;
const MAX_INVENTORY_FILES = 10000;
const HEADER_PROBE_TIMEOUT_MS = 60_000;
const HOST_REFRESH_INTERVAL_MS = 30_000;

const aliases: Record<string, string[]> = {
  unet: ["unet", "diffusion_models"],
  diffusion_models: ["diffusion_models", "unet"],
  text_encoders: ["text_encoders", "clip", "clip_gguf"]
};
const sameComputer = (endpoint: string) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(new URL(endpoint).hostname);
const modelExtension = /\.(safetensors|gguf|ckpt|pth|pt|bin|onnx)$/i;
const manifests: LocalModelFile[] = [
  ...LOCAL_MODEL_BUNDLES.flatMap((bundle) => bundle.files),
  MINIMAX_H3_NATIVE_ENCODER
];
const findManifestFileByFilename = (filename: string) =>
  manifests.find(
    (model) =>
      model.targetPath.split("/").pop()?.toLowerCase() ===
      modelBasename(filename).toLowerCase()
  );
const modelFileMetadata = (filename: string, actualSha256?: string | null) => {
  const manifest = findManifestFileByFilename(filename);
  if (actualSha256 && manifest?.previousVersion?.sha256 === actualSha256)
    return manifest.previousVersion;
  const preset = findMiniMaxH3Speedup(filename);
  return (
    manifest ??
    (preset &&
      LEGACY_H3_SPEEDUP_DOWNLOADS.get(MINIMAX_H3_SPEEDUPS[preset].filename))
  );
};
const operationKey = (
  model: string,
  variant: string,
  role: string,
  filename: string
) => `${model}:${variant}:${role}:${filename}`;
const loadTestKey = (fileOperationKey: string) => `${fileOperationKey}:load`;
const hashKey = (fileOperationKey: string) => `${fileOperationKey}:hash`;

export class ModelSettingsService {
  private hosts = new Map<
    string,
    { available: boolean; objects: Record<string, unknown>; checked: number }
  >();
  private refreshes = new Map<string, Promise<void>>();
  private operations = new Set<string>();
  constructor(
    readonly store: ModelSettingsStore,
    private readonly settings: LibrarySettings,
    private readonly build: {
      version: string;
      commit: string;
      development: boolean;
    }
  ) {}

  async endpoint(value?: string): Promise<string> {
    return normalizeComfyEndpoint(
      value ?? (await this.settings.getComfyEndpoint())
    );
  }

  async observe(
    endpoint: string,
    stats: Record<string, unknown>
  ): Promise<void> {
    const system = asRecord(stats.system);
    const prior = await this.store.endpoint(endpoint);
    const inferred = inferSetupFolders(stats, null);
    const host: CachedModelHost = {
      lastSeenAt: new Date().toISOString(),
      version:
        typeof system?.comfyui_version === "string"
          ? system.comfyui_version
          : null,
      pythonVersion:
        typeof system?.python_version === "string"
          ? system.python_version
          : (prior.host?.pythonVersion ?? null),
      root: inferred.root ?? prior.host?.root ?? null,
      categories: prior.host?.categories ?? {},
      files: prior.host?.files ?? {},
      devices: Array.isArray(stats.devices)
        ? stats.devices.map((value) => {
            const d = asRecord(value);
            return {
              name: d?.name,
              type: d?.type,
              vram_total: d?.vram_total,
              vram_free: d?.vram_free,
              torch_vram_total: d?.torch_vram_total,
              torch_vram_free: d?.torch_vram_free
            };
          })
        : []
    };
    await this.store.update(endpoint, (current) => ({ ...current, host }));
  }

  refresh(endpoint: string): Promise<void> {
    const pending = this.refreshes.get(endpoint);
    if (pending) return pending;
    const refresh = this.refreshHost(endpoint).finally(() =>
      this.refreshes.delete(endpoint)
    );
    this.refreshes.set(endpoint, refresh);
    return refresh;
  }

  refreshHostIfLastSeenOffline(endpoint: string): Promise<void> {
    const wasHostOnlineAtLastRefresh =
      this.hosts.get(endpoint)?.available === true;
    if (wasHostOnlineAtLastRefresh) return Promise.resolve();
    return this.refresh(endpoint);
  }

  private async refreshHost(endpoint: string): Promise<void> {
    try {
      const client = new ComfyClient(endpoint);
      const [stats, objects, inventory] = await Promise.all([
        client.getJson("/system_stats"),
        client.getJson("/object_info"),
        client.getJson("/experiment/models").catch(() => null)
      ]);
      await this.observe(endpoint, stats);
      const folders = inferSetupFolders(stats, inventory);
      const prior = await this.store.endpoint(endpoint);
      const categories = { ...prior.host?.categories, ...folders.categories };
      const files: Record<string, string[]> = {};
      for (const category of new Set([
        "pdd_acc",
        MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_CATEGORY,
        ...LOCAL_MODEL_DEFINITIONS.flatMap((model) =>
          model.variants.flatMap((variant) =>
            variant.components.map((component) => component.category)
          )
        )
      ])) {
        const advertised = await client
          .getJson(`/models/${encodeURIComponent(category)}`)
          .catch(() => null);
        const names = Array.isArray(advertised)
          ? advertised.filter(
              (value): value is string => typeof value === "string"
            )
          : [];
        if (sameComputer(endpoint)) {
          const roots = new Set(
            (aliases[category] ?? [category]).flatMap(
              (key) => categories[key] ?? []
            )
          );
          if (folders.root)
            roots.add(path.join(folders.root, "models", category));
          for (const root of roots)
            names.push(
              ...(await readdir(root, { recursive: true }).catch(() => []))
                .filter((name) => /\.(gguf|safetensors)$/i.test(name))
                .map((name) => name.replaceAll("\\", "/"))
            );
        }
        files[category] = [...new Set(names)].slice(0, MAX_INVENTORY_FILES);
      }
      const availableEncoders = comboChoices(objects.CLIPLoader, "clip_name");
      const nativeEncoder = findFilenameIgnoringCase(
        availableEncoders,
        MINIMAX_H3_NATIVE_ENCODER_FILENAME
      );
      const keepNativeEncoder =
        nativeEncoder &&
        (!findFilenameIgnoringCase(
          availableEncoders,
          MINIMAX_H3_BRIDGED_ENCODER_FILENAME
        ) ||
          !objects[MINIMAX_H3_ENCODER_BRIDGE_NODE] ||
          !readMiniMaxH3EncoderBridgeAdapter({
            comfyNodes: objects,
            filesByCategory: files
          }).isInstalled);
      await this.store.update(endpoint, (current) => {
        if (
          keepNativeEncoder &&
          !current.settings?.models.minimax?.bindings["int8:encoder"]
        ) {
          current.settings ??= { models: {}, memoryPolicy: "auto" };
          const minimax = (current.settings.models.minimax ??=
            defaultModelPreferences("int8"));
          minimax.bindings["int8:encoder"] = nativeEncoder;
        }
        return {
          ...current,
          host: current.host
            ? {
                ...current.host,
                root: folders.root ?? current.host.root,
                categories,
                files
              }
            : undefined
        };
      });
      this.hosts.set(endpoint, {
        available: true,
        objects,
        checked: Date.now()
      });
    } catch {
      this.hosts.set(endpoint, {
        available: false,
        objects: {},
        checked: Date.now()
      });
    }
  }

  private async preferences(endpoint: string): Promise<EndpointModelSettings> {
    const saved = dropRetiredVariantPreferences(
      (await this.store.endpoint(endpoint)).settings ?? {
        models: {},
        memoryPolicy: "auto"
      }
    );
    const minimax = saved.models.minimax;
    if (!minimax?.bindings["int8:accelerator"]) return saved;
    const { "int8:accelerator": accelerator, ...bindings } = minimax.bindings;
    return {
      ...saved,
      models: {
        ...saved.models,
        minimax: {
          ...minimax,
          miniMaxPddFilename: accelerator,
          bindings: { "int8:lora": accelerator, ...bindings }
        }
      }
    };
  }

  private async filePath(
    endpoint: string,
    component: ModelComponentDefinition,
    filename: string,
    pddFilename?: string,
    cachedHost?: CachedModelHost,
    resolveInventory = true
  ): Promise<string | null> {
    if (!sameComputer(endpoint)) return null;
    const host = cachedHost ?? (await this.store.endpoint(endpoint)).host;
    const category =
      component.role === "lora" &&
      configuredMiniMaxSpeedup(filename, pddFilename) === "pdd_acc_8_step"
        ? "pdd_acc"
        : component.category;
    const roots = (aliases[category] ?? [category]).flatMap(
      (category) => host?.categories[category] ?? []
    );
    if (host?.root) roots.push(path.join(host.root, "models", category));
    const relativeName =
      (resolveInventory &&
        findFilenameIgnoringCase(host?.files[category] ?? [], filename)) ||
      filename;
    for (const root of roots) {
      const candidate = path.resolve(root, relativeName.replaceAll("\\", "/"));
      const relative = path.relative(path.resolve(root), candidate);
      if (relative.startsWith("..") || path.isAbsolute(relative)) continue;
      if ((await stat(candidate).catch(() => null))?.isFile()) return candidate;
    }
    return null;
  }

  private capabilities(endpoint: string) {
    const objects = this.hosts.get(endpoint)?.objects ?? {};
    const inputs = asRecord(asRecord(objects.CLIPLoader)?.input);
    const device =
      asRecord(inputs?.optional)?.device ?? asRecord(inputs?.required)?.device;
    const tiled = asRecord(asRecord(objects.VAEDecodeTiled)?.input);
    const attentionOptions = comboChoices(
      objects.ModelAttentionBackend,
      "attention"
    );
    const tiledDecodeInputs: Record<string, unknown> = {};
    for (const [key, value] of Object.entries({
      ...asRecord(tiled?.required),
      ...asRecord(tiled?.optional)
    })) {
      if (!Array.isArray(value)) continue;
      const options = asRecord(value[1]);
      if (options && "default" in options)
        tiledDecodeInputs[key] = options.default;
    }
    return {
      miniMaxAttentionBackend: [
        "comfy kitchen attention",
        "pytorch attention"
      ].find((backend) => attentionOptions.includes(backend)),
      encoderCpu:
        Array.isArray(device) &&
        Array.isArray(device[0]) &&
        device[0].includes("cpu"),
      tiledDecode: !!objects.VAEDecodeTiled,
      tiledDecodeInputs
    };
  }

  async inspect(
    request: ModelSettingsRequest,
    refresh = true
  ): Promise<ModelSettingsSnapshot> {
    const endpoint = await this.endpoint(request.endpoint);
    if (refresh) await this.refresh(endpoint);
    const stored = await this.store.endpoint(endpoint),
      settings = await this.preferences(endpoint);
    const definition = LOCAL_MODEL_DEFINITIONS.find(
      (model) => model.id === request.model
    )!;
    const preferences =
      settings.models[request.model] ??
      defaultModelPreferences(definition.defaultVariant);
    const setupTextVariant = await this.settings.getSetupScriptTextModel();
    const variant = resolveModelVariant(
      definition,
      preferences,
      setupTextVariant
    );
    const usesLlama = variant.components[0]?.loader === "SimpleQwenVLggufV2";
    const ggufFiles =
      usesLlama && this.hosts.get(endpoint)?.available
        ? await new ComfyClient(endpoint)
            .getJson("/models/clip_gguf")
            .catch(() => null)
        : null;
    const components = await Promise.all(
      variant.components.map(async (component) => {
        const host = this.hosts.get(endpoint);
        const isSpeedup =
          definition.id === "minimax" && component.role === "lora";
        const ordinaryFiles = [
          ...comboChoices(host?.objects[component.loader], component.input),
          ...(stored.host?.files[component.category] ?? []),
          ...(Array.isArray(ggufFiles)
            ? ggufFiles.filter(
                (file): file is string => typeof file === "string"
              )
            : [])
        ];
        const pddFiles = isSpeedup
          ? [
              ...comboChoices(host?.objects.MiniMaxH3PDDAccApply, "pdd_file"),
              ...(stored.host?.files.pdd_acc ?? [])
            ]
          : [];
        const normalizePath = (name: string) => name.replaceAll("\\", "/");
        const ordinaryNames = new Set(ordinaryFiles.map(normalizePath));
        const pddOnly = new Set(
          pddFiles.map(normalizePath).filter((name) => !ordinaryNames.has(name))
        );
        const loaderForFile = (filename: string) =>
          selectComfyLoaderForModelFile({
            component,
            filename,
            pddFilename:
              pddOnly.has(normalizePath(filename)) &&
              !findMiniMaxH3Speedup(filename)
                ? filename
                : preferences.miniMaxPddFilename
          });
        const wantedFile =
          preferences.bindings[`${variant.id}:${component.role}`] ??
          component.filename;
        const wantedLoader = loaderForFile(wantedFile);
        const availableFiles = isSpeedup
          ? [
              ...ordinaryFiles.filter(
                (name) => loaderForFile(name) !== "MiniMaxH3PDDAccApply"
              ),
              ...pddFiles.filter(
                (name) => loaderForFile(name) === "MiniMaxH3PDDAccApply"
              )
            ]
          : [
              ...comboChoices(host?.objects[wantedLoader], component.input),
              ...ordinaryFiles
            ];
        // Keep the loader's spelling when the filesystem advertises the same path.
        const byPath = new Map<string, string>();
        for (const name of availableFiles) {
          const key = normalizePath(name);
          if (!byPath.has(key)) byPath.set(key, name);
        }
        const filenames = [...byPath.values()];
        const selectedFile =
          findFilenameIgnoringCase(filenames, wantedFile) ?? wantedFile;
        const loader = loaderForFile(selectedFile);
        const input =
          loader === "MiniMaxH3PDDAccApply" ? "pdd_file" : component.input;
        const isEncoderBridgeNeededForFile = (filename: string) =>
          isMiniMaxH3EncoderBridgeNeeded({
            model: definition.id,
            role: component.role,
            filename
          });
        const encoderBridgeAdapter = readMiniMaxH3EncoderBridgeAdapter({
          comfyNodes: host?.objects ?? {},
          filesByCategory: stored.host?.files ?? {}
        });
        const missingNodesForFile = (filename: string) =>
          host?.available
            ? [
                loaderForFile(filename),
                ...(isEncoderBridgeNeededForFile(filename)
                  ? [MINIMAX_H3_ENCODER_BRIDGE_NODE]
                  : [])
              ]
                .filter((nodeName) => !host.objects[nodeName])
                .map(findComfyNodeRequirement)
            : [];
        const installedFiles = new Set(filenames);
        const installedSpeedups = new Set(filenames.map(findMiniMaxH3Speedup));
        const knownSpeedupFiles = isSpeedup
          ? Object.values(MINIMAX_H3_SPEEDUPS)
              .map((preset) => preset.filename)
              .filter(
                (filename) =>
                  !installedSpeedups.has(findMiniMaxH3Speedup(filename))
              )
          : [];
        const knownEncoderFiles =
          definition.id === "minimax" && component.role === "encoder"
            ? [
                MINIMAX_H3_BRIDGED_ENCODER_FILENAME,
                MINIMAX_H3_NATIVE_ENCODER_FILENAME
              ].filter((name) => !findFilenameIgnoringCase(filenames, name))
            : [];
        const modelFilePattern = usesLlama
          ? /\.gguf$/i
          : definition.id === "text"
            ? /\.safetensors$/i
            : /\.(gguf|safetensors)$/i;
        const choices = await Promise.all(
          [...filenames, ...knownSpeedupFiles, ...knownEncoderFiles]
            .filter((filename) => modelFilePattern.test(filename))
            .map(async (filename) => {
              const choicePath = await this.filePath(
                endpoint,
                component,
                filename,
                loaderForFile(filename) === "MiniMaxH3PDDAccApply"
                  ? filename
                  : undefined,
                stored.host,
                false
              );
              const choiceOperationKey = operationKey(
                request.model,
                variant.id,
                component.role,
                filename
              );
              const latestCheckResult = stored.problems?.[choiceOperationKey];
              const formatCheck =
                stored.formatChecks?.[choiceOperationKey] ??
                (latestCheckResult?.details?.action === "compatibility"
                  ? latestCheckResult
                  : undefined);
              const latestLoadTestResult =
                stored.problems?.[loadTestKey(choiceOperationKey)];
              const hasRecordedFileCheck =
                latestCheckResult !== undefined ||
                latestLoadTestResult !== undefined ||
                formatCheck !== undefined;
              const storedChoiceHash = choicePath
                ? stored.hashes?.[choicePath]
                : undefined;
              const choiceInfo =
                choicePath && (hasRecordedFileCheck || storedChoiceHash)
                  ? await stat(choicePath).catch(() => null)
                  : null;
              const actualSha256 =
                storedChoiceHash &&
                choiceInfo &&
                storedChoiceHash.size === choiceInfo.size &&
                storedChoiceHash.modified === choiceInfo.mtimeMs
                  ? storedChoiceHash.sha256
                  : null;
              const choiceManifestEntry = modelFileMetadata(
                filename,
                actualSha256
              );
              const currentFile = choiceInfo
                ? { size: choiceInfo.size, modified: choiceInfo.mtimeMs }
                : null;
              const formatCheckOutcome: ModelFileChoice["formatCheckOutcome"] =
                (formatCheck &&
                wasRecordedForCurrentFile(formatCheck, currentFile)
                  ? summarizeLatestFileCheck(formatCheck)?.outcome
                  : undefined) ?? "untested";
              const isRecommendedChoice =
                filename.toLowerCase() === component.filename.toLowerCase();
              return {
                filename,
                loader: loaderForFile(filename),
                isInstalled: !!choicePath || installedFiles.has(filename),
                path: choicePath,
                sourceUrl:
                  choiceManifestEntry?.url ??
                  (isRecommendedChoice
                    ? (component.downloadUrl ?? null)
                    : null),
                expectedSha256: choiceManifestEntry?.sha256 ?? null,
                actualSha256,
                missingNodes: missingNodesForFile(filename),
                ...(isEncoderBridgeNeededForFile(filename)
                  ? { encoderBridgeAdapter }
                  : {}),
                formatCheckOutcome,
                latestFileCheck: summarizeLatestFileCheck(
                  findNewestRecordedResult([
                    latestCheckResult,
                    stored.problems?.[hashKey(choiceOperationKey)]
                  ])
                ),
                ...readModelFileCheckStatus({
                  latestCheckResult,
                  latestLoadTestResult,
                  currentFile
                })
              };
            })
        );
        const installedRecommendedFilename = findFilenameIgnoringCase(
          choices
            .filter((choice) => choice.isInstalled)
            .map((choice) => choice.filename),
          component.filename
        );
        const recommendedManifestEntry = findManifestFileByFilename(
          component.filename
        );
        const recommendedFile = {
          filename: installedRecommendedFilename ?? component.filename,
          isInstalled: installedRecommendedFilename !== undefined,
          setupDownloadName:
            recommendedManifestEntry?.targetPath.split("/").pop() ?? null,
          sourceUrl:
            recommendedManifestEntry?.url ?? component.downloadUrl ?? null
        };
        const file = await this.filePath(
          endpoint,
          component,
          selectedFile,
          loader === "MiniMaxH3PDDAccApply" ? selectedFile : undefined
        );
        const selectedFileOperationKey = operationKey(
          request.model,
          variant.id,
          component.role,
          findFilenameIgnoringCase(filenames, selectedFile) ?? selectedFile
        );
        const info = file ? await stat(file) : null;
        const hash = file ? stored.hashes?.[file] : null;
        const actualSha256 =
          hash &&
          info &&
          hash.size === info.size &&
          hash.modified === info.mtimeMs
            ? hash.sha256
            : null;
        const expected = modelFileMetadata(selectedFile, actualSha256);
        const isSelectedFileInstalled =
          !!file || filenames.includes(selectedFile);
        const isRequiredAdapterInstalled =
          !isEncoderBridgeNeededForFile(selectedFile) ||
          encoderBridgeAdapter.isInstalled;
        const currentFile = info
          ? { size: info.size, modified: info.mtimeMs }
          : null;
        const latestLoad =
          stored.problems?.[loadTestKey(selectedFileOperationKey)];
        const latestFileResult = findNewestRecordedResult(
          [
            stored.problems?.[selectedFileOperationKey],
            stored.formatChecks?.[selectedFileOperationKey],
            stored.problems?.[hashKey(selectedFileOperationKey)]
          ].filter(
            (result) =>
              result?.details?.action !== "runtime" &&
              result?.details?.action !== "repair" &&
              (result?.details?.modified === undefined ||
                wasRecordedForCurrentFile(result, currentFile))
          )
        );
        return {
          ...component,
          input,
          loader,
          selectedFile,
          choices,
          recommendedFile,
          path: file,
          sourceUrl:
            expected?.url ??
            (selectedFile === component.filename
              ? (component.downloadUrl ?? null)
              : null),
          expectedSha256: expected?.sha256 ?? null,
          actualSha256,
          status: !this.hosts.get(endpoint)?.available
            ? ("unknown" as const)
            : isSelectedFileInstalled && isRequiredAdapterInstalled
              ? ("installed" as const)
              : ("missing" as const),
          problem:
            latestLoad &&
            latestLoad.status !== "success" &&
            wasRecordedForCurrentFile(latestLoad, currentFile)
              ? latestLoad
              : (latestFileResult ?? null)
        };
      })
    );
    const local = sameComputer(endpoint);
    const python =
      local && stored.host?.root
        ? await findComfyPython({
            comfyDirectory: stored.host.root,
            reportedPythonVersion: stored.host.pythonVersion
          })
        : null;
    const inferred = await this.settings.getInferredComfyInstall();
    const modelsRoot = await this.settings.getLocalModelsRoot();
    const isComfyHostAvailable = this.hosts.get(endpoint)?.available ?? false;
    const comfyHostNodes = this.hosts.get(endpoint)?.objects ?? {};
    const isEncoderBridgeSelected = components.some((component) =>
      isMiniMaxH3EncoderBridgeNeeded({
        model: definition.id,
        role: component.role,
        filename: component.selectedFile
      })
    );
    const missingWorkflowNodes = isComfyHostAvailable
      ? [
          ...new Set([
            ...listModelTypeWorkflowNodes(
              request.model,
              variant.id === "qwen38-27b-q3" || variant.id === "qwen38-27b-q5"
                ? variant.id
                : undefined
            ),
            ...components.map((component) => component.loader),
            ...(isEncoderBridgeSelected ? [MINIMAX_H3_ENCODER_BRIDGE_NODE] : [])
          ])
        ]
          .filter((nodeName) => !comfyHostNodes[nodeName])
          .map(findComfyNodeRequirement)
      : [];
    const root = stored.host?.root;
    const portable = root
      ? await Promise.all([
          stat(path.join(path.dirname(root), "run_nvidia_gpu.bat")).catch(
            () => null
          ),
          stat(
            path.join(path.dirname(root), "python_embeded", "python.exe")
          ).catch(() => null)
        ])
      : [];
    const managed =
      !!root &&
      local &&
      portable.length === 2 &&
      portable.every((file) => file?.isFile()) &&
      ((inferred?.endpoint === endpoint &&
        path.resolve(inferred.directory, "ComfyUI") === path.resolve(root)) ||
        (!!modelsRoot &&
          path.resolve(
            resolveAppFolder(modelsRoot),
            "ComfyUI_windows_portable",
            "ComfyUI"
          ) === path.resolve(root)));
    return {
      endpoint,
      settings,
      modelProblem: resolveModelProblem(
        stored.problems?.[modelProblemKey(request.model, usesLlama)],
        components.find(({ role }) => role === "main")?.problem
      ),
      setupTextVariant,
      model: request.model,
      variant: variant.id,
      components,
      available: this.hosts.get(endpoint)?.available ?? false,
      comfyVersion: stored.host?.version ?? null,
      local,
      python,
      managed,
      capabilities: {
        ...this.capabilities(endpoint),
        ...(usesLlama ? { encoderCpu: true } : {})
      },
      ...(usesLlama && python
        ? {
            isLlamaCppPackageInstalled:
              await readLlamaCppPackageInstalled(python)
          }
        : {}),
      loadersAvailable: components.every(
        (component) => !!this.hosts.get(endpoint)?.objects[component.loader]
      ),
      missingWorkflowNodes,
      missingUpscaleNodes:
        isComfyHostAvailable && !comfyHostNodes[LTX_TILED_SAMPLER_CLASS]
          ? [findComfyNodeRequirement(LTX_TILED_SAMPLER_CLASS)]
          : []
    };
  }

  async save(request: ModelSettingsMutation): Promise<ModelSettingsSnapshot> {
    const snapshot = await this.inspect(request);
    const definition = LOCAL_MODEL_DEFINITIONS.find(
      (model) => model.id === request.model
    )!;
    if (
      ![
        definition.defaultVariant,
        ...definition.variants.map((variant) => variant.id)
      ].includes(request.preferences.variant)
    )
      throw new Error("Unknown model variant");
    const selectedVariant = resolveModelVariant(
      definition,
      request.preferences,
      snapshot.setupTextVariant
    );
    if (
      request.preferences.encoderDevice === "cpu" &&
      selectedVariant.components[0].loader !== "SimpleQwenVLggufV2" &&
      !this.capabilities(snapshot.endpoint).encoderCpu
    )
      throw new Error(
        "The connected loader does not support CPU text encoding"
      );
    if (
      request.preferences.tiledDecode &&
      (!definition.supportsTiledDecode || !snapshot.capabilities.tiledDecode)
    )
      throw new Error("Tiled VAE decoding is unavailable");
    if (
      request.memoryPolicy !== snapshot.settings.memoryPolicy &&
      !snapshot.managed
    )
      throw new Error(
        "Change the memory policy on the ComfyUI host before selecting it here"
      );
    const stored = await this.store.endpoint(snapshot.endpoint);
    const preferences = { ...request.preferences };
    let chosenEncoder: string | undefined;
    if (
      request.model === "minimax" &&
      snapshot.settings.models.minimax?.bindings["int8:encoder"] &&
      !preferences.bindings["int8:encoder"]
    ) {
      const encoder = snapshot.components.find(
        (item) => item.role === "encoder"
      );
      const recommendation = encoder?.choices.find(
        (item) => item.filename === encoder.recommendedFile.filename
      );
      if (
        !recommendation?.isInstalled ||
        !recommendation.encoderBridgeAdapter?.isInstalled ||
        recommendation.missingNodes.length
      )
        throw new Error(H3_BRIDGE_REQUIREMENTS_MISSING);
      chosenEncoder = recommendation.filename;
    }
    const speedupFile = preferences.bindings["int8:lora"];
    if (request.model === "minimax" && speedupFile) {
      const choice = snapshot.components
        .find((component) => component.role === "lora")
        ?.choices.find((choice) => choice.filename === speedupFile);
      if (choice?.loader === "MiniMaxH3PDDAccApply")
        preferences.miniMaxPddFilename = speedupFile;
    }
    for (const [key, filename] of Object.entries(preferences.bindings)) {
      const [variantId, role] = key.split(":");
      const component = definition.variants
        .find((variant) => variant.id === variantId)
        ?.components.find((component) => component.role === role);
      if (!component) throw new Error("Unknown model component binding");
      if (
        filename === component.filename &&
        !isMiniMaxH3EncoderBridgeNeeded({
          model: definition.id,
          role: component.role,
          filename
        })
      )
        continue;
      const previous = snapshot.settings.models[request.model]?.bindings[key];
      if (previous === filename) continue;
      if (
        !snapshot.python &&
        snapshot.available &&
        definition.id === "minimax" &&
        key === "int8:encoder" &&
        modelBasename(filename).toLowerCase() ===
          MINIMAX_H3_NATIVE_ENCODER_FILENAME &&
        comboChoices(
          this.hosts.get(snapshot.endpoint)?.objects.CLIPLoader,
          "clip_name"
        ).includes(filename)
      )
        continue;
      const isEncoderBridgeNeeded = isMiniMaxH3EncoderBridgeNeeded({
        model: definition.id,
        role: component.role,
        filename
      });
      if (isEncoderBridgeNeeded) {
        const bridgedChoice = snapshot.components
          .find((candidate) => candidate.role === role)
          ?.choices.find((choice) => choice.filename === filename);
        const isEncoderBridgeInstalled =
          bridgedChoice?.encoderBridgeAdapter?.isInstalled === true &&
          bridgedChoice.missingNodes.length === 0;
        if (!isEncoderBridgeInstalled)
          throw new Error(H3_BRIDGE_REQUIREMENTS_MISSING);
      }
      const fileOperationKey = operationKey(
        request.model,
        variantId,
        role,
        filename
      );
      const latestCheckResult = stored.problems?.[fileOperationKey];
      const latestLoadTestResult =
        stored.problems?.[loadTestKey(fileOperationKey)];
      const hasAnyPassedFileCheck = [
        latestCheckResult,
        latestLoadTestResult
      ].some(hasModelFileCheckSucceeded);
      if (!hasAnyPassedFileCheck)
        throw new Error(
          "Check the candidate model or successfully load it before selecting this file"
        );
      const file = await this.filePath(
        snapshot.endpoint,
        component,
        filename,
        preferences.miniMaxPddFilename
      );
      const current = file ? await stat(file) : null;
      const checkStatus = current
        ? readModelFileCheckStatus({
            latestCheckResult,
            latestLoadTestResult,
            currentFile: { size: current.size, modified: current.mtimeMs }
          })
        : null;
      if (checkStatus?.loadTestOutcome === "failed")
        throw new Error(
          "This file failed its last load test. Test it again before selecting it."
        );
      if (!checkStatus?.hasPassedModelCheck)
        throw new Error(
          "The candidate changed after it was checked. Check it again before selecting it."
        );
    }
    if (chosenEncoder)
      preferences.bindings = {
        ...preferences.bindings,
        "int8:encoder": chosenEncoder
      };
    await this.store.update(snapshot.endpoint, (current) => ({
      ...current,
      settings: {
        models: {
          ...current.settings?.models,
          [request.model]: preferences
        },
        memoryPolicy: request.memoryPolicy
      }
    }));
    return this.inspect(request, false);
  }

  async check(request: ModelCheckRequest): Promise<ModelOperationResult> {
    const endpoint = await this.endpoint(request.endpoint);
    if (this.operations.has(endpoint))
      throw new Error("A model check is already running for this ComfyUI host");
    this.operations.add(endpoint);
    let fileUnderTest: { operationKey: string; path: string } | undefined;
    let problemKey = modelProblemKey(request.model);
    const isRuntimeCheck =
      request.action === "runtime" || request.action === "repair";
    try {
      const snapshot = await this.inspect(request);
      const component = snapshot.components.find(
        (component) => component.role === (request.role ?? "main")
      );
      if (!component) throw new Error("Unknown component for this variant");
      const usesLlama = component.loader === "SimpleQwenVLggufV2";
      problemKey = modelProblemKey(request.model, usesLlama);
      const requestedFilename = request.filename ?? component.selectedFile;
      const filename =
        findFilenameIgnoringCase(
          component.choices.map((choice) => choice.filename),
          requestedFilename
        ) ?? requestedFilename;
      const candidate = component.choices.find(
        (choice) => choice.filename === filename
      );
      const file =
        filename === component.selectedFile ? component.path : candidate?.path;
      const fileOperationKey = operationKey(
        request.model,
        snapshot.variant,
        component.role,
        filename
      );
      const beforeProbe = file ? await stat(file).catch(() => null) : null;
      let result: ModelOperationResult;
      if (request.action === "hash") {
        if (!file)
          throw new Error(
            "Hashing requires a local model file on the connected ComfyUI host"
          );
        fileUnderTest = { operationKey: hashKey(fileOperationKey), path: file };
        const before = await stat(file),
          sha256 = await hashFile(file),
          after = await stat(file);
        if (before.size !== after.size || before.mtimeMs !== after.mtimeMs)
          throw new Error("The model file changed while hashing");
        await this.store.update(endpoint, (current) => ({
          ...current,
          hashes: {
            ...current.hashes,
            [file]: { size: after.size, modified: after.mtimeMs, sha256 }
          }
        }));
        const expectedSha256OfHashedFile = modelFileMetadata(
          filename,
          sha256
        )?.sha256;
        result = {
          status:
            expectedSha256OfHashedFile && sha256 !== expectedSha256OfHashedFile
              ? "mismatch"
              : "success",
          message: sha256,
          details: { sha256 }
        };
      } else {
        if (!snapshot.python)
          return {
            status: "unsupported",
            message:
              "The connected ComfyUI interpreter could not be verified on this computer. Run the check on its host."
          };
        if (!snapshot.available)
          throw new Error("Reconnect ComfyUI before running model checks");
        if (request.action === "runtime") {
          if (isComfyVersionAtLeast(snapshot.comfyVersion) === false)
            return {
              status: "error",
              message: comfyVersionRequirementName(REQUIRED_COMFYUI_VERSION)
            };
          result = await runModelProbe(snapshot.python, {
            action: "runtime",
            ...(usesLlama ? { llama: true } : {})
          });
          const gpuExpected =
            Number(result.details?.cudaDriverVersion) > 0 ||
            result.details?.metal === true;
          const gpuAvailable = usesLlama
            ? result.details?.llamaGpu === true
            : result.details?.torchGpu === true ||
              result.details?.metal === true;
          const isTextModelSetToCpu =
            request.model === "text" &&
            (usesLlama
              ? resolveGgufLoadSettings(snapshot.settings.models.text).mode ===
                "cpu"
              : snapshot.settings.models.text?.encoderDevice === "cpu");
          const runtimeError = usesLlama
            ? result.details?.llamaError
            : result.details?.torchError;
          if (
            typeof runtimeError === "string" ||
            snapshot.isLlamaCppPackageInstalled === false
          )
            result = {
              ...result,
              status: "error",
              message: usesLlama
                ? `llama-cpp-python — ${typeof runtimeError === "string" ? runtimeError : "ImportError"}`
                : `PyTorch — ${String(runtimeError)}`
            };
          else if (gpuExpected && !gpuAvailable && !isTextModelSetToCpu)
            result = {
              ...result,
              status: "error",
              message:
                "A GPU is present, but this runtime initialized only a CPU backend. Repair the GPU runtime."
            };
          const missingComfyNodes = snapshot.missingWorkflowNodes.map(
            (requirement) => requirement.name
          );
          if (missingComfyNodes.length)
            result = {
              ...result,
              status: "error",
              message: `Required ComfyUI nodes are unavailable: ${missingComfyNodes.join(", ")}`,
              details: { ...result.details, missingComfyNodes }
            };
          await this.store.update(endpoint, (current) => ({
            ...current,
            runtime: { ...current.runtime, [request.model]: result }
          }));
        } else if (request.action === "repair") {
          await this.assertIdle(endpoint);
          result = usesLlama
            ? await repairLlamaRuntime(snapshot.python)
            : await repairGpuRuntime(snapshot.python, "torch");
        } else {
          if (!file)
            throw new Error(
              "Select an installed local file from this ComfyUI host"
            );
          const reference = await this.filePath(
            endpoint,
            component,
            request.model === "minimax" && component.role === "encoder"
              ? MINIMAX_H3_NATIVE_ENCODER_FILENAME
              : component.recommendedFile.filename
          );
          const probedArchitecture = isMiniMaxH3EncoderBridgeNeeded({
            model: request.model,
            role: component.role,
            filename
          })
            ? { model: "text", role: "main" }
            : {
                model: request.model,
                role: component.role,
                ...(usesLlama ? { llama: true } : {})
              };
          if (request.action === "load") await this.assertIdle(endpoint);
          fileUnderTest = { operationKey: fileOperationKey, path: file };
          if (request.action === "compatibility") {
            result = await runModelProbe(
              snapshot.python,
              {
                action: "compatibility",
                ...probedArchitecture,
                path: file,
                reference
              },
              HEADER_PROBE_TIMEOUT_MS
            );
          } else {
            const header = await runModelProbe(
              snapshot.python,
              {
                action: "compatibility",
                ...probedArchitecture,
                path: file,
                reference
              },
              HEADER_PROBE_TIMEOUT_MS
            );
            const isHeaderIncompatible =
              header.status === "mismatch" || header.status === "error";
            if (isHeaderIncompatible) {
              result = header;
            } else {
              await new ComfyClient(endpoint).request("/free", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ unload_models: true, free_memory: true })
              });
              await new ComfyClient(endpoint).getJson("/system_stats");
              const definition = LOCAL_MODEL_DEFINITIONS.find(
                (model) => model.id === request.model
              )!;
              const preferences =
                snapshot.settings.models[request.model] ??
                defaultModelPreferences(definition.defaultVariant);
              const loader =
                candidate?.loader ??
                selectComfyLoaderForModelFile({
                  component,
                  filename,
                  pddFilename: preferences.miniMaxPddFilename
                });
              if (!this.hosts.get(endpoint)?.objects[loader])
                throw new Error(`Required loader is missing: ${loader}`);
              const stored = await this.store.endpoint(endpoint);
              const main = snapshot.components[0];
              const baseLoader = selectComfyLoaderForModelFile({
                component: main,
                filename: main.selectedFile
              });
              result = await runModelProbe(snapshot.python, {
                action: "load",
                ...probedArchitecture,
                path: file,
                root: stored.host?.root,
                categories: stored.host?.categories,
                loader,
                baseLoader,
                memoryPolicy: snapshot.settings.memoryPolicy,
                ...(usesLlama
                  ? {
                      options: await this.ggufLoadOptions(
                        endpoint,
                        file,
                        preferences
                      )
                    }
                  : {}),
                baseInputs: { [main.input]: main.selectedFile },
                inputs: {
                  [loader === "MiniMaxH3PDDAccApply"
                    ? "pdd_file"
                    : component.role === "lora"
                      ? "lora_name"
                      : component.input]: filename,
                  ...(loader === "MiniMaxH3PDDAccApply"
                    ? {
                        nfe: "8",
                        lora_strength: 1,
                        head_strength: 1,
                        on_off_grid: "error",
                        partition_check: "warn"
                      }
                    : {}),
                  ...(component.clipType
                    ? {
                        type: component.clipType,
                        device: preferences.encoderDevice
                      }
                    : {})
                }
              });
            }
          }
        }
      }
      const fingerprint = file ? await stat(file).catch(() => null) : null;
      if (
        result.status === "success" &&
        beforeProbe &&
        (beforeProbe.size !== fingerprint?.size ||
          beforeProbe.mtimeMs !== fingerprint?.mtimeMs)
      )
        result = {
          status: "error",
          message:
            "The model file changed while it was being checked. Check it again."
        };
      result = {
        ...result,
        details: {
          ...result.details,
          action: request.action,
          ...(fingerprint
            ? { size: fingerprint.size, modified: fingerprint.mtimeMs }
            : {})
        }
      };
      await this.store.recordProblem(
        endpoint,
        fileUnderTest?.operationKey ?? problemKey,
        result
      );
      if (request.action === "load")
        await this.store.recordProblem(
          endpoint,
          loadTestKey(fileOperationKey),
          result
        );
      return result;
    } catch (error) {
      const result: ModelOperationResult = {
        status: "error",
        message: error instanceof Error ? error.message : String(error)
      };
      if (isRuntimeCheck)
        await this.store.recordProblem(endpoint, problemKey, result);
      if (fileUnderTest)
        await this.recordFailedFileCheck(
          endpoint,
          request.action,
          fileUnderTest,
          result
        );
      return result;
    } finally {
      this.operations.delete(endpoint);
    }
  }

  private async recordFailedFileCheck(
    endpoint: string,
    action: ModelCheckRequest["action"],
    fileUnderTest: { operationKey: string; path: string },
    failure: ModelOperationResult
  ): Promise<void> {
    const fingerprint = await stat(fileUnderTest.path).catch(() => null);
    const result: ModelOperationResult = {
      ...failure,
      details: {
        action,
        ...(fingerprint
          ? { size: fingerprint.size, modified: fingerprint.mtimeMs }
          : {})
      }
    };
    await this.store.recordProblem(
      endpoint,
      fileUnderTest.operationKey,
      result
    );
    if (action === "load")
      await this.store.recordProblem(
        endpoint,
        loadTestKey(fileUnderTest.operationKey),
        result
      );
  }

  private async assertIdle(endpoint: string): Promise<void> {
    const queue = await new ComfyClient(endpoint).getJson("/queue");
    if (
      (Array.isArray(queue.queue_running) && queue.queue_running.length) ||
      (Array.isArray(queue.queue_pending) && queue.queue_pending.length)
    )
      throw new Error(
        "Wait until ComfyUI's render queue is empty before checking model loads or repairing dependencies"
      );
  }

  async prepare(
    endpoint: string,
    graph: ComfyGraph,
    preserveSpeedup = false
  ): Promise<ComfyGraph> {
    const known = Object.values(graph).some((node) =>
      LOCAL_MODEL_DEFINITIONS.some((model) =>
        model.variants.some((variant) =>
          variant.components.some(
            (component) =>
              component.role === "main" &&
              isNodeLoadingForClipType(component, node) &&
              matchesWorkflowModel(component, node.inputs[component.input])
          )
        )
      )
    );
    if (
      !known &&
      !Object.values(graph).some((node) =>
        Object.values(node.inputs).some(
          (value) => typeof value === "string" && modelExtension.test(value)
        )
      )
    )
      return graph;
    if (
      Date.now() - (this.hosts.get(endpoint)?.checked ?? 0) >
      HOST_REFRESH_INTERVAL_MS
    )
      await this.refresh(endpoint);
    if (!known)
      return this.resolveGraphModelFiles(endpoint, structuredClone(graph));
    const prepared = applyModelGraphSettings(
      graph,
      await this.preferences(endpoint),
      await this.settings.getSetupScriptTextModel(),
      this.capabilities(endpoint),
      preserveSpeedup
    );
    return this.resolveGraphModelFiles(endpoint, prepared);
  }

  private resolveGraphModelFiles(
    endpoint: string,
    graph: ComfyGraph
  ): ComfyGraph {
    const objects = this.hosts.get(endpoint)?.objects;
    if (!objects) return graph;
    for (const node of Object.values(graph)) {
      for (const [input, value] of Object.entries(node.inputs)) {
        if (typeof value !== "string" || !modelExtension.test(value)) continue;
        const advertised = comboChoices(objects[node.class_type], input);
        const filename = findFilenameIgnoringCase(advertised, value);
        if (filename) node.inputs[input] = filename;
      }
    }
    return graph;
  }

  async miniMaxSpeedupBinding(endpoint: string) {
    const preferences = (await this.preferences(endpoint)).models.minimax;
    const filename = preferences?.bindings["int8:lora"];
    return filename
      ? {
          filename,
          preset: configuredMiniMaxSpeedup(
            filename,
            preferences?.miniMaxPddFilename
          )
        }
      : undefined;
  }

  async allowsCpuTextInstall() {
    const settings = await this.preferences(await this.endpoint());
    return resolveGgufLoadSettings(settings.models.text).mode === "cpu";
  }

  private async ggufLoadOptions(
    endpoint: string,
    file: string | null,
    preferences?: ModelPreferences,
    fallbackBytes?: number
  ): Promise<GgufLoadOptions> {
    const settings = resolveGgufLoadSettings(preferences);
    const layers = await this.textLayers(
      endpoint,
      file,
      settings,
      fallbackBytes
    );
    return {
      layers,
      context: settings.context,
      batch: settings.batch,
      offloadCache: layers !== 0 && settings.offloadCache,
      memoryMap: settings.memoryMap
    };
  }

  private async textLayers(
    endpoint: string,
    file: string | null,
    settings: TextLoadSettings,
    fallbackBytes = 0
  ): Promise<number> {
    if (settings.mode === "cpu") return 0;
    if (settings.mode === "all") return ALL_GPU_LAYERS;
    if (settings.mode === "custom") return settings.gpuLayers;
    const stored = await this.store.endpoint(endpoint);
    const totalVram = Math.max(
      0,
      ...(stored.host?.devices ?? []).map((device) => {
        const d = asRecord(device);
        if (d?.type === "cpu") return 0;
        return typeof d?.vram_total === "number" ? d.vram_total : 0;
      })
    );
    const bytes = file
      ? ((await stat(file).catch(() => null))?.size ?? fallbackBytes)
      : fallbackBytes;
    if (!totalVram || !bytes) return 0;
    const baseReserveBytes = 2147483648;
    const reserve =
      baseReserveBytes + settings.context * BYTES_RESERVED_PER_CONTEXT_TOKEN;
    const layersThatFit = Math.floor(
      ((totalVram - reserve) / bytes) * QWEN_TRANSFORMER_LAYERS
    );
    if (layersThatFit >= QWEN_TRANSFORMER_LAYERS) return ALL_GPU_LAYERS;
    return Math.max(0, layersThatFit);
  }

  async configuredGguf(endpoint: string) {
    const refresh =
      Date.now() - (this.hosts.get(endpoint)?.checked ?? 0) >
      HOST_REFRESH_INTERVAL_MS;
    const snapshot = await this.inspect({ endpoint, model: "text" }, refresh);
    const component = snapshot.components[0];
    const options = await this.ggufLoadOptions(
      endpoint,
      component.path,
      snapshot.settings.models.text,
      findManifestFileByFilename(component.selectedFile)?.bytes
    );
    return {
      variant: snapshot.variant,
      path: component.path,
      filename: component.selectedFile,
      options,
      isPackageInstalled: snapshot.isLlamaCppPackageInstalled
    };
  }

  async recordFailure(
    endpoint: string,
    message: string,
    graph: ComfyGraph
  ): Promise<void> {
    const preferences = await this.preferences(endpoint);
    for (const definition of LOCAL_MODEL_DEFINITIONS) {
      const names = new Set(
        definition.variants.flatMap((variant) =>
          variant.components
            .filter((component) => component.role === "main")
            .flatMap((component) => [
              component.filename,
              ...(component.workflowFilenames ?? [])
            ])
        )
      );
      for (const file of Object.values(
        preferences.models[definition.id]?.bindings ?? {}
      ))
        names.add(file);
      const mainComponents = definition.variants.flatMap((variant) =>
        variant.components.filter((component) => component.role === "main")
      );
      const usesLlama =
        definition.id === "text" &&
        Object.values(graph).some(
          (node) => node.class_type === "SimpleQwenVLggufV2"
        );
      const involved =
        usesLlama ||
        Object.values(graph).some((node) =>
          mainComponents.some((component) => {
            const loadedFilename = node.inputs[component.input];
            return (
              isNodeLoadingForClipType(component, node) &&
              typeof loadedFilename === "string" &&
              [...names].some((name) =>
                findFilenameIgnoringCase([loadedFilename], name)
              )
            );
          })
        );
      if (involved)
        await this.store.recordProblem(
          endpoint,
          modelProblemKey(definition.id, usesLlama),
          {
            status: "error",
            message,
            details: {
              kind: /out of memory|cudaMalloc|failed to allocate.*(?:CUDA|GPU)/i.test(
                message
              )
                ? "gpu-memory"
                : "load-failure",
              recordedAt: new Date().toISOString()
            }
          }
        );
    }
  }

  async diagnostics(value?: string): Promise<Record<string, unknown>> {
    const endpoint = await this.endpoint(value);
    await this.refresh(endpoint);
    const stored = await this.store.endpoint(endpoint),
      hardware = await probeHardware();
    const root =
      stored.host?.root && sameComputer(endpoint)
        ? stored.host.root
        : await this.settings.getLibraryRoot();
    const disk = await statfs(root)
      .then((info) => ({
        path: root,
        freeBytes: Number(info.bavail) * Number(info.bsize)
      }))
      .catch(() => null);
    const gpu = await promisify(execFile)(
      "nvidia-smi",
      [
        "--query-gpu=name,memory.total,memory.free,driver_version",
        "--format=csv,noheader,nounits"
      ],
      { windowsHide: true, timeout: 5000 }
    )
      .then((value) => value.stdout.trim())
      .catch(() => null);
    const models = await Promise.all(
      LOCAL_MODEL_DEFINITIONS.map((model) =>
        this.inspect({ model: model.id, endpoint }, false)
      )
    );
    const inventoryFiles = new Map<
      string,
      { targetPath: string; url?: string; sha256?: string }
    >(manifests.map((file) => [file.targetPath, file]));
    for (const definition of LOCAL_MODEL_DEFINITIONS)
      for (const variant of definition.variants)
        for (const component of variant.components) {
          const targetPath = `models/${component.category}/${component.filename}`;
          if (!inventoryFiles.has(targetPath))
            inventoryFiles.set(targetPath, {
              targetPath,
              url: component.downloadUrl
            });
        }
    const inventory = await Promise.all(
      [...inventoryFiles.values()].map(async (file) => {
        const parts = file.targetPath.split("/");
        const filename = parts.pop()!;
        const category = parts.slice(1).join("/");
        const absolute = await this.filePath(
          endpoint,
          { role: "main", filename, category, loader: "", input: "" },
          filename
        );
        const info = absolute ? await stat(absolute).catch(() => null) : null;
        const hash = absolute ? stored.hashes?.[absolute] : null;
        const actualSha256 =
          info &&
          hash &&
          hash.size === info.size &&
          hash.modified === info.mtimeMs
            ? hash.sha256
            : null;
        const expected = file.sha256
          ? modelFileMetadata(filename, actualSha256)
          : file;
        return {
          targetPath: file.targetPath,
          path: absolute,
          sourceUrl: expected?.url ?? null,
          expectedSha256: expected?.sha256 ?? null,
          actualSha256,
          status: !this.hosts.get(endpoint)?.available
            ? "unknown"
            : absolute || stored.host?.files[category]?.includes(filename)
              ? "installed"
              : "missing",
          problem:
            Object.entries(stored.problems ?? {}).find(
              ([key, result]) =>
                key.endsWith(`:${filename}`) && result.status !== "success"
            )?.[1] ?? null
        };
      })
    );
    const modelsRoot = await this.settings.getLocalModelsRoot();
    const engineMarker = modelsRoot
      ? await stat(
          path.join(
            resolveAppFolder(modelsRoot),
            ".downloads",
            "engine-installed.json"
          )
        ).catch(() => null)
      : null;
    return {
      capturedAt: new Date().toISOString(),
      mago: this.build,
      endpoint,
      setupKind: !sameComputer(endpoint)
        ? "external-url"
        : engineMarker &&
            modelsRoot &&
            stored.host?.root &&
            path.resolve(stored.host.root) ===
              path.resolve(
                resolveAppFolder(modelsRoot),
                "ComfyUI_windows_portable",
                "ComfyUI"
              )
          ? "wizard"
          : "existing-local",
      setupCompleted: await this.settings.hasCompletedLocalSetup(),
      hardware: {
        scope: "Mago computer",
        platform: platform(),
        release: release(),
        cpu: cpus()[0]?.model ?? null,
        ramTotalBytes: totalmem(),
        ramFreeBytes: freemem(),
        graphics: hardware.graphicsCards ?? hardware.graphicsCardName,
        nvidia: { units: "MiB", csv: gpu },
        disk
      },
      comfy: {
        available: this.hosts.get(endpoint)?.available ?? false,
        lastSeenAt: stored.host?.lastSeenAt ?? null,
        version: stored.host?.version ?? null,
        pythonVersion: stored.host?.pythonVersion ?? null,
        devices: stored.host?.devices ?? [],
        hardwareScope: sameComputer(endpoint)
          ? "same computer"
          : "remote ComfyUI host",
        stale: !this.hosts.get(endpoint)?.available
      },
      models: models.map((model) => ({
        model: model.model,
        variant: model.variant,
        settings: model.settings.models[model.model],
        python: model.python,
        managed: model.managed,
        files: model.components.map(({ choices, ...component }) => component)
      })),
      inventory,
      runtime: stored.runtime ?? {},
      problems: stored.problems ?? {}
    };
  }
}
