import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import type { BrowserWindow } from "electron";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LOCAL_MODEL_BUNDLES } from "../../shared/localModelManifest";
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
  scriptTextModel: "qwen38-27b-q5",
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
  it.each([
    {
      variant: "qwen38-27b-q3",
      bundleId: "local-llm-q3",
      name: LOCAL_SCRIPT_MODEL_FILES.llmQ3,
      bytes: 13146393504,
      sha256: "7b20f0679da6f5c6ec7971e241630f44fe1e123e5c99bfea90c433268b355723"
    },
    {
      variant: "qwen38-27b-q5",
      bundleId: "local-llm-q5",
      name: LOCAL_SCRIPT_MODEL_FILES.llmQ5,
      bytes: 20976962464,
      sha256: "a9c4a1d9f7298dfb00c95dd83241530bc07b141ee01ec6962cd31b39d746837c"
    }
  ] as const)(
    "pins managed and manual $variant downloads to the same file",
    async ({ variant, bundleId, name, bytes, sha256 }) => {
      const url = `https://huggingface.co/unsloth/Qwen3.8-27B-GGUF/resolve/4af51b3542f775b0a8e4b310bfb3f17e01c306c9/${name}`;
      const bundle = LOCAL_MODEL_BUNDLES.find((entry) => entry.id === bundleId);
      expect(bundle?.files).toMatchObject([
        {
          targetPath: `models/text_encoders/${name}`,
          url,
          bytes,
          sha256
        }
      ]);
      const selected = { ...settings, scriptTextModel: variant };
      const [download] = await resolveSetupRequirements(selected, [name]);
      expect(download).toMatchObject({
        name,
        url,
        downloadUrl: url,
        downloadSha256: sha256
      });
      await expect(
        downloadSetupRequirement(window, selected, name)
      ).rejects.toThrow("SHA-256");
      expect(fetchMock).toHaveBeenCalledWith(url, expect.anything());
      expect(await readdir(directory)).toEqual([]);
    }
  );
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
