import type {
  ComfySettings,
  ScriptSetupRequirement
} from "../../shared/contracts";
import { MINIMAX_H3_BRIDGED_ENCODER_FILENAME } from "../../shared/minimaxH3EncoderBridge";
import { prepareSetupModelFiles } from "../modelSettings/prepareSetupModelFiles";

import {
  evaluateScriptSetup,
  SCRIPT_SETUP_MODEL_FILES
} from "./probeScriptSetup";
import { addSetupDestinations } from "./setupDestinations";

const PATH_TIMEOUT_MS = 5000;

export type DownloadableSetupRequirement = ScriptSetupRequirement & {
  downloadUrl: string;
};

export const resolveSetupRequirements = async (
  settings: ComfySettings,
  names: string[]
): Promise<DownloadableSetupRequirement[]> => {
  const endpoint = settings.endpoint.replace(/\/$/, "");
  const read = async (route: string) => {
    try {
      const response = await fetch(`${endpoint}${route}`, {
        signal: AbortSignal.timeout(PATH_TIMEOUT_MS)
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  };
  const [stats, inventory] = await Promise.all([
    read("/system_stats"),
    read("/experiment/models")
  ]);
  // Resolve URLs from our own catalog; the renderer only supplies a name.
  const catalog = evaluateScriptSetup({}, settings);
  if (names.includes(MINIMAX_H3_BRIDGED_ENCODER_FILENAME)) {
    const { files } = await prepareSetupModelFiles(
      endpoint,
      SCRIPT_SETUP_MODEL_FILES,
      []
    );
    const encoder = files.find(
      (item) => item.name === MINIMAX_H3_BRIDGED_ENCODER_FILENAME
    );
    const download = catalog.encoderBridge?.find(
      (item) => item.name === MINIMAX_H3_BRIDGED_ENCODER_FILENAME
    );
    if (encoder && download) download.folder = `models/${encoder.folder}/`;
  }
  const setup = addSetupDestinations(catalog, stats, inventory);
  const knownRequirements = [
    ...setup.nodes,
    ...setup.models,
    ...setup.optionalStepLoras,
    ...(setup.legacySpeedups ?? []),
    ...(setup.encoderBridge ?? []),
    ...setup.vfxLoras,
    ...setup.optional.flatMap((group) => group.requirements)
  ];
  return names.map((name) => {
    const requirement = knownRequirements.find((item) => item.name === name);
    if (!requirement?.downloadUrl)
      throw new Error(
        "This requirement must be installed by updating ComfyUI."
      );
    return { ...requirement, downloadUrl: requirement.downloadUrl };
  });
};
