import { comfyVersionRequirementName } from "./comfyVersionRequirementName";
import type { ScriptSetupRequirement } from "./contracts";
import { REQUIRED_COMFYUI_VERSION } from "./requiredComfyVersion";

export const isNodeRequirementMet = ({
  name,
  status
}: Pick<ScriptSetupRequirement, "name" | "status">) => {
  const isUnreadComfyVersion =
    name === comfyVersionRequirementName(REQUIRED_COMFYUI_VERSION) &&
    status === "unknown";
  return status === "installed" || isUnreadComfyVersion;
};
