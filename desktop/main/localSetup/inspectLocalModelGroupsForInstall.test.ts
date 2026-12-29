import { describe, expect, it, vi } from "vitest";

import type { SelectedModelGroupVariants } from "../../shared/localModelGroups";

import { inspectLocalModelGroupsForInstall } from "./inspectLocalModelGroupsForInstall";
import { readLocalModelGroupsStatus } from "./readLocalModelGroupsStatus";

const GIB = 1_073_741_824;

const settingsWith = ({
  savedModelGroupVariants,
  installedModelGroups = {}
}: {
  savedModelGroupVariants: SelectedModelGroupVariants;
  installedModelGroups?: Record<string, string[]>;
}) => ({
  getLocalModelsRoot: async () => null,
  getSelectedModelGroupVariants: async () => savedModelGroupVariants,
  getInstalledModelGroups: async () => installedModelGroups,
  recordInstalledModelGroup: vi.fn(async () => {})
});

const localLlmMissingFileNames = (
  inspection: Awaited<ReturnType<typeof inspectLocalModelGroupsForInstall>>
) =>
  inspection.groups
    .find((group) => group.groupId === "local-llm")
    ?.missingItems.map((item) => item.name)
    .join();

describe("inspectLocalModelGroupsForInstall", () => {
  it("includes the shared W4A8 file, adapter and node pack once in Minimal without llama.cpp", async () => {
    const settings = settingsWith({ savedModelGroupVariants: {} });
    const inspection = await inspectLocalModelGroupsForInstall(
      settings,
      async () => 8 * GIB
    );
    const names = inspection.groups
      .find((g) => g.groupId === "minimal")!
      .items.map((item) => item.name);
    expect(names).toContain("qwen3.8_27b_w4a8.safetensors");
    expect(names).toContain("ComfyUI-H3-Text-Encoders");
    expect(names).toContain(
      "minimax_h3_32b_pk_lora_vision_qwen3.8_27b.safetensors"
    );
    expect(names).not.toContain("qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors");
    expect(names).not.toContain("ComfyUI_Simple_Qwen3-VL-gguf");
    const status = await readLocalModelGroupsStatus(
      settings,
      async () => 24 * GIB
    );
    expect(status.groups.find((g) => g.groupId === "local-llm")).toMatchObject({
      missingBytes: 0,
      isIncludedInMinimal: true
    });
  });
  it.each(["qwen38-27b-q3", "qwen38-27b-q5"])(
    "retains %s and installs the Simple Qwen node pack even on a fresh machine",
    async (variant) => {
      const settings = settingsWith({
        savedModelGroupVariants: { "local-llm": variant }
      });
      const inspection = await inspectLocalModelGroupsForInstall(
        settings,
        async () => 24 * GIB
      );
      expect(inspection.selectedModelGroupVariantsForInstall["local-llm"]).toBe(
        variant
      );
      const items = inspection.groups.find(
        (g) => g.groupId === "local-llm"
      )!.items;
      expect(items).toHaveLength(2);
      expect(items[0].name).toBe("ComfyUI_Simple_Qwen3-VL-gguf");
      expect(items[1].name).toContain(variant.endsWith("q3") ? "Q3" : "Q5");
    }
  );
  it("preserves an explicit text model setting without scanning the hardware", async () => {
    const saved = settingsWith({
      savedModelGroupVariants: { "local-llm": "qwen38-27b-w4a8" }
    });
    const hardware = vi.fn(async () => 8 * GIB);
    const inspection = await inspectLocalModelGroupsForInstall(
      { ...saved, getScriptTextVariantOverride: async () => "qwen38-27b-w4a8" },
      hardware
    );
    expect(inspection.selectedModelGroupVariantsForInstall["local-llm"]).toBe(
      "qwen38-27b-w4a8"
    );
    expect(localLlmMissingFileNames(inspection)).toContain("w4a8");
    expect(hardware).not.toHaveBeenCalled();
  });
  it("measures a not-installed Local LLM at the variant this machine will get", async () => {
    const settings = settingsWith({
      savedModelGroupVariants: { "local-llm": "qwen38-27b-w4a8" }
    });
    const inspection = await inspectLocalModelGroupsForInstall(
      settings,
      async () => 16 * GIB
    );
    expect(inspection.selectedModelGroupVariantsForInstall).toEqual({
      "local-llm": "qwen38-27b-w4a8"
    });
    expect(inspection.hardwareVariantGroupIdsPickedForInstall).toEqual([
      "local-llm"
    ]);
    expect(localLlmMissingFileNames(inspection)).toContain("w4a8");
    expect(settings.recordInstalledModelGroup).not.toHaveBeenCalled();
  });

  it("keeps the saved variant of a Local LLM that is already recorded", async () => {
    const readVideoMemoryBytes = vi.fn(async () => 16 * GIB);
    const inspection = await inspectLocalModelGroupsForInstall(
      settingsWith({
        savedModelGroupVariants: { "local-llm": "qwen38-27b-w4a8" },
        installedModelGroups: { "local-llm": [] }
      }),
      readVideoMemoryBytes
    );
    expect(inspection.selectedModelGroupVariantsForInstall).toEqual({
      "local-llm": "qwen38-27b-w4a8"
    });
    expect(inspection.hardwareVariantGroupIdsPickedForInstall).toEqual([]);
    expect(readVideoMemoryBytes).not.toHaveBeenCalled();
  });
});
