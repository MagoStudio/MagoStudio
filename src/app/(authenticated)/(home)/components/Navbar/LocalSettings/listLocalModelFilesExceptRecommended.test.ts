import { describe, expect, it } from "vitest";

import { MINIMAX_H3_SPEEDUPS } from "../../../../../../../desktop/shared/minimaxH3Speedups";
import type { ModelFileChoice } from "../../../../../../../desktop/shared/modelSettings";

import { listLocalModelFilesExceptRecommended } from "./listLocalModelFilesExceptRecommended";

const choice = (filename: string): ModelFileChoice => ({
  filename,
  path: null,
  hasPassedModelCheck: false,
  formatCheckOutcome: "untested",
  loadTestOutcome: "untested",
  missingNodes: [],
  latestFileCheck: null,
  sourceUrl: null,
  expectedSha256: null,
  actualSha256: null
});
const recommendedFile = {
  filename: "Qwen-Image-Edit-2511-Q5_K_M.gguf",
  isInstalled: true,
  setupDownloadName: null,
  sourceUrl: null
};

describe("listLocalModelFilesExceptRecommended", () => {
  it("puts installed and missing speedup presets before custom files", () => {
    const presets = MINIMAX_H3_SPEEDUPS;
    const draft = presets.pika_flex_2_step.filename;
    const turbo = presets.pika_flex_4_step.filename;
    const hd = presets.pika_flex_8_step.filename;
    const legacy = `archive/${presets.minimax_turbo_4_step.filename}`;
    const pdd = presets.pdd_acc_8_step.filename;
    const choices = [
      choice("z.safetensors"),
      { ...choice(legacy), isInstalled: true },
      choice("a.safetensors"),
      { ...choice(pdd), isInstalled: false },
      choice(hd),
      { ...choice(turbo), isInstalled: true },
      { ...choice(draft), isInstalled: false }
    ];
    expect(
      listLocalModelFilesExceptRecommended(choices, {
        ...recommendedFile,
        filename: hd,
        isInstalled: false
      }).map((file) => file.filename)
    ).toEqual([draft, turbo, legacy, pdd, "z.safetensors", "a.safetensors"]);
  });

  it("leaves the recommended file out of the local files", () => {
    expect(
      listLocalModelFilesExceptRecommended(
        [choice("Qwen-Image-Edit-2511-Q5_K_M.gguf"), choice("custom.gguf")],
        recommendedFile
      ).map((file) => file.filename)
    ).toEqual(["custom.gguf"]);
  });

  it("treats a differently cased copy as the recommended file", () => {
    expect(
      listLocalModelFilesExceptRecommended(
        [choice("qwen-image-edit-2511-q5_k_m.gguf"), choice("custom.gguf")],
        recommendedFile
      ).map((file) => file.filename)
    ).toEqual(["custom.gguf"]);
  });
});
