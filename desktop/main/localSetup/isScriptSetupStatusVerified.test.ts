import { describe, expect, it } from "vitest";

import type {
  ScriptSetupRequirement,
  ScriptSetupStatus
} from "../../shared/contracts";

import { isScriptSetupStatusVerified } from "./isScriptSetupStatusVerified";

const requirementWithStatus = (
  status: ScriptSetupRequirement["status"]
): ScriptSetupRequirement => ({
  name: "model.safetensors",
  url: "https://example.com/model.safetensors",
  status
});

const setupStatusWith = (
  overrides: Partial<ScriptSetupStatus>
): ScriptSetupStatus => ({
  ready: true,
  nodes: [],
  models: [],
  optionalStepLoras: [],
  optional: [],
  vfxLoras: [],
  ...overrides
});

describe("isScriptSetupStatusVerified", () => {
  it("accepts a result where every requirement is installed or missing", () => {
    expect(
      isScriptSetupStatusVerified(
        setupStatusWith({
          models: [
            requirementWithStatus("installed"),
            requirementWithStatus("missing")
          ]
        })
      )
    ).toBe(true);
  });

  it("rejects a result with a requirement the probe could not verify", () => {
    expect(
      isScriptSetupStatusVerified(
        setupStatusWith({
          optional: [
            {
              id: "script-text",
              title: "Script text",
              requirements: [requirementWithStatus("unknown")]
            }
          ]
        })
      )
    ).toBe(false);
  });
});
