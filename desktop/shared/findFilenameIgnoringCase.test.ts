import { describe, expect, it } from "vitest";

import { findFilenameIgnoringCase } from "./findFilenameIgnoringCase";

describe("findFilenameIgnoringCase", () => {
  it("returns the installed spelling when only the casing differs", () => {
    expect(
      findFilenameIgnoringCase(
        ["other.gguf", "qwen-image-edit-2511-q5_k_m.gguf"],
        "Qwen-Image-Edit-2511-Q5_K_M.gguf"
      )
    ).toBe("qwen-image-edit-2511-q5_k_m.gguf");
  });

  it("prefers an exact match over a case-insensitive one", () => {
    expect(
      findFilenameIgnoringCase(["model.GGUF", "model.gguf"], "model.gguf")
    ).toBe("model.gguf");
  });

  it("preserves explicit paths and prefers a root file over subfolders", () => {
    const files = ["z/model.gguf", "a\\Model.GGUF", "MODEL.GGUF"];
    expect(findFilenameIgnoringCase(files, "model.gguf")).toBe("MODEL.GGUF");
    expect(findFilenameIgnoringCase(files, "a/model.gguf")).toBe(
      "a\\Model.GGUF"
    );
    expect(findFilenameIgnoringCase(files, "other/model.gguf")).toBeUndefined();
    expect(findFilenameIgnoringCase(files.slice(0, 2), "model.gguf")).toBe(
      "a\\Model.GGUF"
    );
  });

  it("returns undefined when no file matches", () => {
    expect(findFilenameIgnoringCase(["a.gguf"], "b.gguf")).toBeUndefined();
  });
});
