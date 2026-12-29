import { describe, expect, it } from "vitest";

import { comfyVersionRequirementName } from "./comfyVersionRequirementName";
import { isNodeRequirementMet } from "./isNodeRequirementMet";
import { REQUIRED_COMFYUI_VERSION } from "./requiredComfyVersion";

const versionRow = comfyVersionRequirementName(REQUIRED_COMFYUI_VERSION);

describe("isNodeRequirementMet", () => {
  it.each([
    { name: versionRow, status: "installed", expected: true },
    { name: versionRow, status: "unknown", expected: true },
    { name: versionRow, status: "missing", expected: false },
    { name: "VAELoader", status: "installed", expected: true },
    { name: "VAELoader", status: "unknown", expected: false },
    { name: "VAELoader", status: "missing", expected: false }
  ] as const)(
    "returns $expected for $name with status $status",
    ({ name, status, expected }) => {
      expect(isNodeRequirementMet({ name, status })).toBe(expected);
    }
  );
});
