import { describe, expect, it } from "vitest";

import { comfyVersionRequirementName } from "../../../../../desktop/shared/comfyVersionRequirementName";
import { MINIMAX_H3_STEP_LORAS } from "../../../../../desktop/shared/minimaxH3StepLoras";
import { REQUIRED_COMFYUI_VERSION } from "../../../../../desktop/shared/requiredComfyVersion";

import { isLocalShotsSetupReady } from "./isLocalShotsSetupReady";

const turboFileWithStatus = (status: "installed" | "missing") => ({
  installKind: "model" as const,
  name: MINIMAX_H3_STEP_LORAS[4].loraFile,
  url: "https://example.com/slow.safetensors",
  status
});

describe("isLocalShotsSetupReady", () => {
  it("allows the installed 8-step preset while both other Pika presets are missing", () => {
    const status = {
      ready: true,
      nodes: [],
      models: [
        {
          ...turboFileWithStatus("installed"),
          name: MINIMAX_H3_STEP_LORAS[8].loraFile
        }
      ],
      optionalStepLoras: [
        turboFileWithStatus("missing"),
        {
          ...turboFileWithStatus("missing"),
          name: MINIMAX_H3_STEP_LORAS[2].loraFile
        }
      ]
    };
    expect(isLocalShotsSetupReady(status, "pika_flex_8_step")).toBe(true);
    expect(isLocalShotsSetupReady(status, "pika_flex_4_step")).toBe(false);
    expect(isLocalShotsSetupReady(status, "pika_flex_2_step")).toBe(false);
  });
  it("allows an installed alternate LoRA when only the HD file is missing", () => {
    const status = {
      ready: false,
      nodes: [],
      models: [
        {
          ...turboFileWithStatus("missing"),
          name: MINIMAX_H3_STEP_LORAS[8].loraFile
        }
      ],
      optionalStepLoras: [turboFileWithStatus("installed")]
    };
    expect(isLocalShotsSetupReady(status, "pika_flex_4_step")).toBe(true);
    expect(isLocalShotsSetupReady(status, "pika_flex_8_step")).toBe(false);
    expect(
      isLocalShotsSetupReady(
        {
          ...status,
          nodes: [{ ...turboFileWithStatus("missing"), name: "VAELoader" }]
        },
        "pika_flex_4_step"
      )
    ).toBe(false);
  });
  it.each([
    { status: "unknown", expected: true },
    { status: "missing", expected: false }
  ] as const)(
    "returns $expected for an alternate LoRA when the ComfyUI version row is $status",
    ({ status, expected }) => {
      expect(
        isLocalShotsSetupReady(
          {
            ready: false,
            nodes: [
              {
                installKind: "core",
                name: comfyVersionRequirementName(REQUIRED_COMFYUI_VERSION),
                url: "https://example.com/comfyui",
                status
              }
            ],
            models: [
              {
                ...turboFileWithStatus("missing"),
                name: MINIMAX_H3_STEP_LORAS[8].loraFile
              }
            ],
            optionalStepLoras: [turboFileWithStatus("installed")]
          },
          "pika_flex_4_step"
        )
      ).toBe(expected);
    }
  );
  it("requires the selected turbo LoRA", () => {
    expect(
      isLocalShotsSetupReady(
        { ready: true, optionalStepLoras: [turboFileWithStatus("missing")] },
        4
      )
    ).toBe(false);
  });

  it("allows HD with a ready minimum setup and turbo with its installed LoRA", () => {
    expect(
      isLocalShotsSetupReady({ ready: true, optionalStepLoras: [] }, 8)
    ).toBe(true);
    expect(
      isLocalShotsSetupReady(
        { ready: true, optionalStepLoras: [turboFileWithStatus("installed")] },
        4
      )
    ).toBe(true);
  });

  it("blocks rendering when the minimum setup is missing", () => {
    expect(
      isLocalShotsSetupReady({ ready: false, optionalStepLoras: [] }, 4)
    ).toBe(false);
  });
});
