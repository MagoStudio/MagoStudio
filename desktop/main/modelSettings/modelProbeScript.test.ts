import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runModelProbe } from "./runModelProbe";

describe("native model header probe", () => {
  let directory: string;
  beforeEach(async () => {
    directory = await mkdtemp(path.join(os.tmpdir(), "model-header-"));
  });
  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });
  const integer = (value: number, size: 4 | 8) => {
    const b = Buffer.alloc(size);
    if (size === 8) b.writeBigUInt64LE(BigInt(value));
    else b.writeUInt32LE(value);
    return b;
  };
  const string = (value: string) =>
    Buffer.concat([integer(Buffer.byteLength(value), 8), Buffer.from(value)]);
  const gguf = (width: number, blocks = 64, predictionLayers = 0) =>
    Buffer.concat([
      Buffer.from("GGUF"),
      integer(3, 4),
      integer(1, 8),
      integer(4, 8),
      string("general.architecture"),
      integer(8, 4),
      string("qwen35"),
      string("qwen35.embedding_length"),
      integer(4, 4),
      integer(width, 4),
      string("qwen35.block_count"),
      integer(4, 4),
      integer(blocks, 4),
      string("qwen35.nextn_predict_layers"),
      integer(4, 4),
      integer(predictionLayers, 4),
      string("blk.0.attn_norm.weight"),
      integer(1, 4),
      integer(width, 8),
      integer(0, 4),
      integer(0, 8),
      Buffer.alloc(width * 4)
    ]);
  it.each([
    [5120, 64, 0, "success"],
    [5120, 65, 1, "success"],
    [4096, 64, 0, "mismatch"]
  ] as const)(
    "checks the GGUF architecture for %i-wide %i-layer files",
    async (width, blocks, predictionLayers, expected) => {
      const file = path.join(directory, "model.gguf");
      await writeFile(file, gguf(width, blocks, predictionLayers));
      const input = { action: "compatibility", model: "text", path: file };
      expect(
        (await runModelProbe("python", { ...input, llama: true })).status
      ).toBe(expected);
      expect((await runModelProbe("python", input)).status).toBe("mismatch");
    }
  );
  const textModelSafetensors = ({
    width = 5120,
    layerCount = 64,
    attentionName = "linear_attn"
  } = {}) => {
    const prefix = "model.language_model.";
    const names = [
      "norm.weight",
      ...Array.from(
        { length: layerCount },
        (_, layer) => `layers.${layer}.input_layernorm.weight`
      ),
      `layers.0.${attentionName}.A_log`
    ];
    const tensorBytes = width * 2;
    const header = Buffer.from(
      JSON.stringify(
        Object.fromEntries(
          names.map((name, position) => [
            prefix + name,
            {
              dtype: "BF16",
              shape: [width],
              data_offsets: [
                position * tensorBytes,
                (position + 1) * tensorBytes
              ]
            }
          ])
        )
      )
    );
    return Buffer.concat([
      integer(header.length, 8),
      header,
      Buffer.alloc(names.length * tensorBytes)
    ]);
  };
  const safetensors = (width: number, prefix = "") => {
    const header = Buffer.from(
      JSON.stringify({
        [prefix + "norm.weight"]: {
          dtype: "F32",
          shape: [width],
          data_offsets: [0, width * 4]
        }
      })
    );
    return Buffer.concat([
      integer(header.length, 8),
      header,
      Buffer.alloc(width * 4)
    ]);
  };
  const checkTextModel = async (filename: string, contents: Buffer) => {
    const file = path.join(directory, filename);
    await writeFile(file, contents);
    return runModelProbe("python", {
      action: "compatibility",
      model: "text",
      role: "main",
      path: file
    });
  };
  it("accepts Qwen 27B text weights without comparing them to the recommended quantization", async () => {
    const reference = path.join(directory, "recommended.safetensors");
    const candidate = path.join(directory, "custom.safetensors");
    await writeFile(reference, safetensors(8));
    await writeFile(candidate, textModelSafetensors());
    const result = await runModelProbe("python", {
      action: "compatibility",
      model: "text",
      role: "main",
      path: candidate,
      reference
    });
    expect(result.status).toBe("success");
  });
  it.each([
    { width: 4096 },
    { layerCount: 32 },
    { attentionName: "self_attn" }
  ])("rejects a text model with %o", async (shape) => {
    const result = await checkTextModel(
      "wrong.safetensors",
      textModelSafetensors(shape)
    );
    expect(result.status).toBe("mismatch");
    expect(result.message).toBe("TEXT_MODEL_SHAPE_MISMATCH");
  });
  it("rejects a GGUF text model with the format ComfyUI needs", async () => {
    const result = await checkTextModel(
      "old.gguf",
      Buffer.concat([
        Buffer.from("GGUF"),
        integer(3, 4),
        integer(1, 8),
        integer(0, 8),
        integer(1, 8),
        Buffer.from("t"),
        integer(1, 4),
        integer(8, 8),
        integer(0, 4),
        integer(0, 8),
        Buffer.alloc(32)
      ])
    );
    expect(result.status).toBe("mismatch");
    expect(result.message).toBe("SAFETENSORS_EXPECTED");
  });
  it("compares actual safetensors dimensions without loading weights into a GPU", async () => {
    const reference = path.join(directory, "recommended.safetensors"),
      candidate = path.join(directory, "custom.safetensors");
    await writeFile(reference, safetensors(8));
    await writeFile(candidate, safetensors(16));
    const mismatch = await runModelProbe("python", {
      action: "compatibility",
      model: "minimax",
      path: candidate,
      reference
    });
    expect(mismatch.status).toBe("mismatch");
    expect(mismatch.details?.mismatches).toEqual([
      { tensor: "norm.weight", expected: [8], actual: [16] }
    ]);
    await writeFile(candidate, safetensors(8));
    expect(
      (
        await runModelProbe("python", {
          action: "compatibility",
          model: "minimax",
          path: candidate,
          reference
        })
      ).status
    ).toBe("success");
  });
  it.each([false, true])(
    "compares MiniMax checkpoint namespaces in either direction (prefixed reference: %s)",
    async (prefixedReference) => {
      const reference = path.join(directory, "recommended.safetensors");
      const candidate = path.join(directory, "singularity.safetensors");
      const prefix = "model.diffusion_model.";
      await writeFile(
        reference,
        safetensors(8, prefixedReference ? prefix : "")
      );
      await writeFile(
        candidate,
        safetensors(8, prefixedReference ? "" : prefix)
      );
      const request = {
        action: "compatibility",
        model: "minimax",
        role: "main",
        path: candidate,
        reference
      };
      const matched = await runModelProbe("python", request);
      expect(matched.status).toBe("success");
      expect(matched.details?.comparedTensors).toBe(1);
      await writeFile(
        candidate,
        safetensors(16, prefixedReference ? "" : prefix)
      );
      const mismatch = await runModelProbe("python", request);
      expect(mismatch.status).toBe("mismatch");
      expect(mismatch.details?.mismatches).toEqual([
        { tensor: "norm.weight", expected: [8], actual: [16] }
      ]);
    }
  );
  it("does not strip diffusion namespaces from other components", async () => {
    const reference = path.join(directory, "recommended.safetensors");
    const candidate = path.join(directory, "wrong-component.safetensors");
    await writeFile(reference, safetensors(8));
    await writeFile(candidate, safetensors(8, "model.diffusion_model."));
    const result = await runModelProbe("python", {
      action: "compatibility",
      model: "minimax",
      role: "encoder",
      path: candidate,
      reference
    });
    expect(result.status).toBe("mismatch");
  });
  it("reports corrupt headers as file errors rather than GPU memory failures", async () => {
    const file = path.join(directory, "broken.gguf");
    await writeFile(file, "GGUF");
    const result = await runModelProbe("python", {
      action: "compatibility",
      model: "text",
      path: file
    });
    expect(result.status).toBe("error");
    expect(result.details?.kind).toBe("load-failure");
    expect(result.message).toContain("Truncated");
  });
  it("defers LoRAs with different ranks to the base-model load test", async () => {
    const lora = (rank: number) => {
      const bytes = rank * 8 * 4;
      const header = Buffer.from(
        JSON.stringify({
          "layer.lora_up.weight": {
            dtype: "F32",
            shape: [8, rank],
            data_offsets: [0, bytes]
          },
          "layer.lora_down.weight": {
            dtype: "F32",
            shape: [rank, 8],
            data_offsets: [bytes, bytes * 2]
          }
        })
      );
      return Buffer.concat([
        integer(header.length, 8),
        header,
        Buffer.alloc(bytes * 2)
      ]);
    };
    const reference = path.join(directory, "recommended.safetensors");
    const candidate = path.join(directory, "custom.safetensors");
    await writeFile(reference, lora(2));
    await writeFile(candidate, lora(4));
    const result = await runModelProbe("python", {
      action: "compatibility",
      model: "minimax",
      role: "lora",
      path: candidate,
      reference
    });
    expect(result.status).toBe("unknown");
    expect(result.message).toContain("selected base model");
    await writeFile(candidate, lora(4).subarray(0, 50));
    expect(
      (
        await runModelProbe("python", {
          action: "compatibility",
          model: "minimax",
          role: "lora",
          path: candidate,
          reference
        })
      ).status
    ).toBe("error");
  });
  it("rejects a valid safetensors header whose weights are truncated", async () => {
    const file = path.join(directory, "truncated.safetensors");
    const bytes = safetensors(16);
    await writeFile(file, bytes.subarray(0, bytes.length - 32));
    const result = await runModelProbe("python", {
      action: "compatibility",
      model: "minimax",
      path: file,
      reference: file
    });
    expect(result.status).toBe("error");
    expect(result.message).toContain("Truncated");
  });
});
