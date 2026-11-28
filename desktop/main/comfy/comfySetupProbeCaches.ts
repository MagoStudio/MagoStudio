import type {
  ComfyModelStatus,
  ScriptSetupStatus
} from "../../shared/contracts";
import { isScriptSetupStatusVerified } from "../localSetup/isScriptSetupStatusVerified";

import { ComfyProbeCache } from "./ComfyProbeCache";

export const scriptSetupStatusCache = new ComfyProbeCache<ScriptSetupStatus>(
  isScriptSetupStatusVerified
);

export const comfyModelStatusCache = new ComfyProbeCache<ComfyModelStatus>(
  (status) =>
    status.ready ||
    status.missingNodes.length > 0 ||
    status.missingModels.length > 0
);

export const invalidateComfySetupProbeCaches = () => {
  scriptSetupStatusCache.invalidate();
  comfyModelStatusCache.invalidate();
};

const lastKnownComfyAvailabilityByEndpoint = new Map<string, boolean>();

export const recordComfyAvailability = (
  endpoint: string,
  isComfyAvailable: boolean
) => {
  const wasComfyAvailableAtLastCheck =
    lastKnownComfyAvailabilityByEndpoint.get(endpoint) === true;
  lastKnownComfyAvailabilityByEndpoint.set(endpoint, isComfyAvailable);
  const hasComfyComeOnline = isComfyAvailable && !wasComfyAvailableAtLastCheck;
  if (hasComfyComeOnline) invalidateComfySetupProbeCaches();
  return { hasComfyComeOnline };
};
