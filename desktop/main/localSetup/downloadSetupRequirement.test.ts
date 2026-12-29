import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import type { BrowserWindow } from "electron";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LOCAL_MODEL_BUNDLES } from "../../shared/localModelManifest";
import {
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME
} from "../../shared/minimaxH3EncoderBridge";
import {
  MINIMAX_H3_SPEEDUPS,
  MINIMAX_H3_SPEEDUP_IDS
} from "../../shared/minimaxH3Speedups";
import { LOCAL_SCRIPT_MODEL_FILES } from "../scriptProjects/comfyScriptProjectClient";

import { downloadSetupRequirement } from "./downloadSetupRequirement";
import { resolveSetupRequirements } from "./resolveSetupRequirements";
const { picker } = vi.hoisted(() => ({ picker: vi.fn() }));
vi.mock("electron", () => ({ dialog: { showOpenDialog: picker } }));
const settings = {
  endpoint: "http://127.0.0.1:8188",
  vlmBackend: "qwen3-vl-2b-gguf",
  scriptTextModel: "qwen38-27b-w4a8",
  textModelProvider: "cloud"
} as const;
const window = {} as BrowserWindow;
const filename = LOCAL_SCRIPT_MODEL_FILES.videoVae;
let directory: string;
let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(async () => {
  directory = await mkdtemp(path.join(os.tmpdir(), "mago-download-test-"));
  picker.mockResolvedValue({ canceled: false, filePaths: [directory] });
  fetchMock = vi.fn(async (url: string) => {
    if (url.endsWith("/system_stats"))
      return Response.json({
        system: { argv: [path.join(directory, "main.py")] }
      });
    if (url.endsWith("/experiment/models"))
      return Response.json([{ name: "vae", folders: [directory] }]);
    return new Response("model bytes", {
      headers: { "content-type": "application/octet-stream" }
    });
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  await rm(directory, { recursive: true, force: true });
});
describe("requirement downloads", () => {
  it("pins managed and manual text model downloads to the same file", async () => {
    const name = LOCAL_SCRIPT_MODEL_FILES.llm;
    const bytes = 17286101500;
    const sha256 =
      "9b992a8f6142e6bad602ecc7bab1a56580483c2651824dd0ae64c346e08f60a5";
    const url = `https://huggingface.co/Comfy-Org/Qwen3.8-27B/resolve/a5cd28c6adbf5e84d2367db27ce7ca8ba136b003/text_encoders/${name}`;
    const bundle = LOCAL_MODEL_BUNDLES.find(
      (entry) => entry.id === "local-llm"
    );
    expect(bundle?.files).toMatchObject([
      {
        targetPath: `models/text_encoders/${name}`,
        url,
        bytes,
        sha256
      }
    ]);
    const [download] = await resolveSetupRequirements(settings, [name]);
    expect(download).toMatchObject({
      name,
      url,
      downloadUrl: url,
      downloadSha256: sha256
    });
    await expect(
      downloadSetupRequirement(window, settings, name)
    ).rejects.toThrow("SHA-256");
    expect(fetchMock).toHaveBeenCalledWith(url, expect.anything());
    expect(await readdir(directory)).toEqual([]);
  });
  it("resolves the optional PDD loader to its pinned node archive", async () => {
    const [node] = await resolveSetupRequirements(settings, [
      "MiniMaxH3PDDAccApply"
    ]);
    expect(node).toMatchObject({
      installKind: "node",
      downloadUrl: expect.stringContaining(
        "/archive/311a65dd53832d8a5f8177a9d5fb923c09e35a90.zip"
      ),
      downloadSha256: expect.stringMatching(/^[a-f0-9]{64}$/),
      folder: path.join(directory, "custom_nodes")
    });
  });
  it("resolves the H3 encoder adapter to its pinned file in clip_projections", async () => {
    const [adapter] = await resolveSetupRequirements(settings, [
      MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME
    ]);
    expect(adapter).toMatchObject({
      installKind: "model",
      folder: path.join(directory, "models", "clip_projections"),
      downloadUrl: MINIMAX_H3_ENCODER_BRIDGE_ADAPTER.url,
      downloadSha256: MINIMAX_H3_ENCODER_BRIDGE_ADAPTER.sha256
    });
  });
  it.each(MINIMAX_H3_SPEEDUP_IDS)(
    "resolves the download for %s to its ComfyUI model folder",
    async (preset) => {
      const { filename } = MINIMAX_H3_SPEEDUPS[preset];
      const [requirement] = await resolveSetupRequirements(settings, [
        filename
      ]);
      expect(requirement).toMatchObject({
        name: filename,
        installKind: "model",
        folder: path.join(
          directory,
          "models",
          preset === "pdd_acc_8_step" ? "pdd_acc" : "loras"
        ),
        downloadUrl: expect.stringContaining(filename),
        downloadSha256: expect.stringMatching(/^[a-f0-9]{64}$/)
      });
    }
  );
  it("defaults the picker to the discovered folder and writes the model", async () => {
    expect(await downloadSetupRequirement(window, settings, filename)).toEqual({
      outcome: "saved",
      savedTo: path.join(directory, filename)
    });
    expect(picker).toHaveBeenCalledWith(
      window,
      expect.objectContaining({ defaultPath: directory })
    );
    expect(await readFile(path.join(directory, filename), "utf8")).toBe(
      "model bytes"
    );
  });
  it("does not download when the picker is canceled", async () => {
    picker.mockResolvedValue({ canceled: true, filePaths: [] });
    expect(
      await downloadSetupRequirement(window, settings, filename)
    ).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("preserves an existing file", async () => {
    await writeFile(path.join(directory, filename), "existing");
    await expect(
      downloadSetupRequirement(window, settings, filename)
    ).rejects.toThrow();
    expect(await readFile(path.join(directory, filename), "utf8")).toBe(
      "existing"
    );
  });
  it("retains resumable files after a stream failure", async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (!url.includes("huggingface.co")) return Response.json({});
      return new Response(
        new ReadableStream({
          pull(controller) {
            controller.error(new Error("Transfer interrupted"));
          }
        })
      );
    });
    await expect(
      downloadSetupRequirement(window, settings, filename)
    ).rejects.toThrow("Transfer interrupted");
    expect(await readdir(directory)).toContain(filename + ".mago-part.json");
  });
});

it("refuses a cached node ZIP that does not match the pinned bundle hash", async () => {
  const zip = path.join(directory, "ComfyUI-KJNodes.zip");
  await writeFile(zip, "tampered archive");
  await expect(
    downloadSetupRequirement(window, settings, "MiniMaxChunkFeedForward")
  ).rejects.toThrow("SHA-256");
  const remaining = await readdir(directory);
  expect(
    remaining.some((name) => name.startsWith("ComfyUI-KJNodes.zip.invalid-"))
  ).toBe(true);
  expect(remaining).not.toContain("ComfyUI-KJNodes");
});
