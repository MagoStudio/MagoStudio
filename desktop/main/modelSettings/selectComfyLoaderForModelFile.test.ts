import { describe, expect, it } from "vitest";

import { selectComfyLoaderForModelFile } from "./selectComfyLoaderForModelFile";

const mainComponent = { role: "main", loader: "UNETLoader" } as const;

describe("selectComfyLoaderForModelFile", () => {
  it("loads a GGUF main model with the GGUF loader in ComfyUI", () => {
    expect(
      selectComfyLoaderForModelFile({
        component: mainComponent,
        filename: "Custom-Main.GGUF"
      })
    ).toBe("UnetLoaderGGUF");
  });

  it("loads any other main model with the core UNET loader in ComfyUI", () => {
    expect(
      selectComfyLoaderForModelFile({
        component: mainComponent,
        filename: "custom-main.safetensors"
      })
    ).toBe("UNETLoader");
  });

  it("keeps the definition loader for text models and non-main components", () => {
    expect(
      selectComfyLoaderForModelFile({
        component: { role: "main", loader: "CLIPLoader" },
        filename: "text.safetensors"
      })
    ).toBe("CLIPLoader");
    expect(
      selectComfyLoaderForModelFile({
        component: { role: "vae", loader: "VAELoader" },
        filename: "vae.gguf"
      })
    ).toBe("VAELoader");
  });
});
