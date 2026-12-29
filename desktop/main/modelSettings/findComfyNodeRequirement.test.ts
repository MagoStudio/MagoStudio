import { describe, expect, it } from "vitest";

import { findComfyNodeRequirement } from "./findComfyNodeRequirement";

describe("findComfyNodeRequirement", () => {
  it("finds the downloadable node pack that provides a custom node", () => {
    expect(findComfyNodeRequirement("UnetLoaderGGUF")).toMatchObject({
      name: "UnetLoaderGGUF",
      url: "https://github.com/city96/ComfyUI-GGUF",
      installKind: "node",
      status: "missing",
      downloadUrl: expect.any(String)
    });
  });

  it("finds the pinned node pack of the MiniMax H3 encoder bridge", () => {
    expect(findComfyNodeRequirement("PlatosKeyPatchCLIP")).toMatchObject({
      url: "https://github.com/alisson-anjos/ComfyUI-H3-Text-Encoders",
      installKind: "node",
      downloadUrl: expect.stringContaining(
        "/archive/8a38d362380bac49107579136ecf8ea12dced72e.zip"
      )
    });
  });

  it("treats a core node as a ComfyUI update without a download", () => {
    const requirement = findComfyNodeRequirement("VAELoader");
    expect(requirement).toMatchObject({
      installKind: "core",
      url: "https://github.com/Comfy-Org/ComfyUI",
      status: "missing"
    });
    expect(requirement.downloadUrl).toBeUndefined();
  });

  it("falls back to a ComfyUI update for a node the catalog does not know", () => {
    expect(findComfyNodeRequirement("SomeUnknownLoader")).toEqual({
      name: "SomeUnknownLoader",
      url: "https://github.com/Comfy-Org/ComfyUI",
      installKind: "core",
      status: "missing"
    });
  });
});
