import { describe, expect, it } from "vitest";

import { MINIMAX_H3_STEP_LORAS } from "../../../../../desktop/shared/minimaxH3StepLoras";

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
