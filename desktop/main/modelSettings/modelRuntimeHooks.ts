import type { MiniMaxH3Speedup } from "../../shared/minimaxH3Speedups";
import type { GgufLoadOptions } from "../../shared/modelSettings";
import type { ComfyGraph } from "../comfy/comfyGraph";

import { applyModelGraphSettings } from "./applyModelGraphSettings";

type ModelRuntimeHooks = {
  prepare: (
    endpoint: string,
    graph: ComfyGraph,
    preserveSpeedup?: boolean
  ) => Promise<ComfyGraph>;
  observe: (endpoint: string, stats: Record<string, unknown>) => Promise<void>;
  refreshHostIfLastSeenOffline: (endpoint: string) => Promise<void>;
  miniMaxSpeedupBinding?: (
    endpoint: string
  ) => Promise<{ filename: string; preset: MiniMaxH3Speedup } | undefined>;
  configuredGguf?: (endpoint: string) => Promise<{
    variant: string;
    path: string | null;
    filename: string;
    options: GgufLoadOptions;
    isPackageInstalled?: boolean | null;
  }>;
  allowsCpuTextInstall?: () => Promise<boolean>;
  memoryPolicy: (endpoint: string) => Promise<"auto" | "low-vram">;
  failed: (
    endpoint: string,
    message: string,
    graph: ComfyGraph
  ) => Promise<void>;
};
let hooks: ModelRuntimeHooks | null = null;
export const configureModelRuntimeHooks = (value: ModelRuntimeHooks | null) => {
  hooks = value;
};
export const prepareModelGraph = (
  endpoint: string,
  graph: ComfyGraph,
  preserveSpeedup = false
): Promise<ComfyGraph> =>
  hooks
    ? hooks.prepare(endpoint, graph, preserveSpeedup)
    : Promise.resolve(
        applyModelGraphSettings(
          graph,
          { models: {}, memoryPolicy: "auto" },
          "qwen38-27b-w4a8",
          undefined,
          preserveSpeedup
        )
      );
export const observeModelHost = (
  endpoint: string,
  stats: Record<string, unknown>
): Promise<void> =>
  hooks ? hooks.observe(endpoint, stats) : Promise.resolve();
export const refreshModelHostIfLastSeenOffline = (
  endpoint: string
): Promise<void> =>
  hooks ? hooks.refreshHostIfLastSeenOffline(endpoint) : Promise.resolve();
export const readMiniMaxSpeedupBinding = (endpoint: string) =>
  hooks?.miniMaxSpeedupBinding?.(endpoint);
export const readModelMemoryPolicy = (
  endpoint: string
): Promise<"auto" | "low-vram"> =>
  hooks ? hooks.memoryPolicy(endpoint) : Promise.resolve("auto");
export const readConfiguredGguf = async (endpoint: string, variant: string) => {
  if (variant === "qwen38-27b-w4a8") return null;
  const configured = await hooks?.configuredGguf?.(endpoint);
  return configured?.variant === variant ? configured : null;
};
export const allowsCpuTextInstall = () =>
  hooks?.allowsCpuTextInstall?.() ?? Promise.resolve(false);
export const recordModelFailure = (
  endpoint: string,
  message: string,
  graph: ComfyGraph
): Promise<void> =>
  hooks ? hooks.failed(endpoint, message, graph) : Promise.resolve();
