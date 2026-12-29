import { REQUIRED_COMFYUI_VERSION } from "./requiredComfyVersion";

const parseComfyVersion = (version: string): number[] | null => {
  const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(version.trim());
  return match ? match.slice(1).map(Number) : null;
};

export const isComfyVersionAtLeast = (
  reportedVersion: unknown,
  requiredVersion = REQUIRED_COMFYUI_VERSION
): boolean | null => {
  if (typeof reportedVersion !== "string") return null;
  const reported = parseComfyVersion(reportedVersion);
  const required = parseComfyVersion(requiredVersion);
  if (!reported || !required) return null;
  for (let index = 0; index < required.length; index++) {
    if (reported[index] !== required[index])
      return reported[index] > required[index];
  }
  return true;
};
