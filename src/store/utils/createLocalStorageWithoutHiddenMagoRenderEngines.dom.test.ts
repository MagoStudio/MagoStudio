import { VideoEngine } from "@models/video/types";
import { beforeEach, describe, expect, it } from "vitest";

import { createLocalStorageWithoutHiddenMagoRenderEngines } from "./createLocalStorageWithoutHiddenMagoRenderEngines";

const STORAGE_KEY = "render-settings-test";
const defaultStorage = {
  selectedModelName: VideoEngine.happy_wan,
  prompt: "default"
};

const replaceHiddenSelection = (savedStorage: typeof defaultStorage) => ({
  ...defaultStorage,
  prompt: savedStorage.prompt
});

describe("createLocalStorageWithoutHiddenMagoRenderEngines", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("reads a saved Mago render engine selection as its replacement", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ selectedModelName: VideoEngine.V5_0_0, prompt: "old" })
    );
    const storage = createLocalStorageWithoutHiddenMagoRenderEngines(
      defaultStorage,
      replaceHiddenSelection
    );

    expect(storage.getItem(STORAGE_KEY, defaultStorage)).toEqual({
      selectedModelName: VideoEngine.happy_wan,
      prompt: "old"
    });
  });

  it("keeps a saved API engine selection", () => {
    const savedStorage = {
      selectedModelName: VideoEngine.runmux_seedance_2_5,
      prompt: "saved"
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedStorage));
    const storage = createLocalStorageWithoutHiddenMagoRenderEngines(
      defaultStorage,
      replaceHiddenSelection
    );

    expect(storage.getItem(STORAGE_KEY, defaultStorage)).toEqual(savedStorage);
  });

  it("keeps a Mago render engine that is itself the default of its tab", () => {
    const maskDefaultStorage = {
      selectedModelName: VideoEngine.v1_0_0_mask,
      prompt: ""
    };
    const savedMaskStorage = { ...maskDefaultStorage, prompt: "saved" };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedMaskStorage));
    const storage = createLocalStorageWithoutHiddenMagoRenderEngines(
      maskDefaultStorage,
      () => maskDefaultStorage
    );

    expect(storage.getItem(STORAGE_KEY, maskDefaultStorage)).toEqual(
      savedMaskStorage
    );
  });

  it("writes through to localStorage", () => {
    const storage = createLocalStorageWithoutHiddenMagoRenderEngines(
      defaultStorage,
      replaceHiddenSelection
    );
    const nextStorage = {
      selectedModelName: VideoEngine.kling_o1,
      prompt: "new"
    };

    storage.setItem(STORAGE_KEY, nextStorage);

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")).toEqual(
      nextStorage
    );
  });
});
