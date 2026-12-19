import { VoiceSignature } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { resolveInitialVoiceSourceMode } from "./resolveInitialVoiceSourceMode";

const THIS_CHARACTER_LAYER_ID = "layer-episode-2";
const OTHER_CHARACTER_LAYER_ID = "layer-episode-1";

const STOCK_VOICE_SIGNATURE: VoiceSignature = {
  provider: "elevenlabs",
  voice_id: "eleven-stock",
  name: "Hazel",
  preview_url: null
};

const LIBRARY_VOICE_SIGNATURE: VoiceSignature = {
  provider: "elevenlabs",
  voice_id: "eleven-library",
  library_voice_asset_id: "library-voice",
  name: "Aomori",
  preview_url: null
};

describe("resolveInitialVoiceSourceMode", () => {
  it("opens on My voices while the user's voices are still loading", () => {
    expect(
      resolveInitialVoiceSourceMode({
        savedVoiceSignature: null,
        savedLibraryVoice: null,
        characterLayerId: THIS_CHARACTER_LAYER_ID,
        hasReusableLibraryVoices: false,
        isInitialVoiceSourceModeLoading: true
      })
    ).toBe("mine");
  });

  it("opens on My voices while the saved library voice is still loading", () => {
    expect(
      resolveInitialVoiceSourceMode({
        savedVoiceSignature: LIBRARY_VOICE_SIGNATURE,
        savedLibraryVoice: undefined,
        characterLayerId: THIS_CHARACTER_LAYER_ID,
        hasReusableLibraryVoices: true,
        isInitialVoiceSourceModeLoading: true
      })
    ).toBe("mine");
  });

  it("opens on My voices for a character with no voice when the user has voices", () => {
    expect(
      resolveInitialVoiceSourceMode({
        savedVoiceSignature: null,
        savedLibraryVoice: null,
        characterLayerId: THIS_CHARACTER_LAYER_ID,
        hasReusableLibraryVoices: true,
        isInitialVoiceSourceModeLoading: false
      })
    ).toBe("mine");
  });

  it("opens on the library for a character with no voice when the user has none", () => {
    expect(
      resolveInitialVoiceSourceMode({
        savedVoiceSignature: null,
        savedLibraryVoice: null,
        characterLayerId: THIS_CHARACTER_LAYER_ID,
        hasReusableLibraryVoices: false,
        isInitialVoiceSourceModeLoading: false
      })
    ).toBe("library");
  });

  it("opens on the library for a stock voice, even when the user has voices", () => {
    expect(
      resolveInitialVoiceSourceMode({
        savedVoiceSignature: STOCK_VOICE_SIGNATURE,
        savedLibraryVoice: null,
        characterLayerId: THIS_CHARACTER_LAYER_ID,
        hasReusableLibraryVoices: true,
        isInitialVoiceSourceModeLoading: false
      })
    ).toBe("library");
  });

  it("opens on My voices for a voice designed for another character", () => {
    expect(
      resolveInitialVoiceSourceMode({
        savedVoiceSignature: LIBRARY_VOICE_SIGNATURE,
        savedLibraryVoice: {
          source: "designed",
          character_layer_id: OTHER_CHARACTER_LAYER_ID
        },
        characterLayerId: THIS_CHARACTER_LAYER_ID,
        hasReusableLibraryVoices: true,
        isInitialVoiceSourceModeLoading: false
      })
    ).toBe("mine");
  });

  it("opens on Create for a voice designed for this character", () => {
    expect(
      resolveInitialVoiceSourceMode({
        savedVoiceSignature: LIBRARY_VOICE_SIGNATURE,
        savedLibraryVoice: {
          source: "designed",
          character_layer_id: THIS_CHARACTER_LAYER_ID
        },
        characterLayerId: THIS_CHARACTER_LAYER_ID,
        hasReusableLibraryVoices: true,
        isInitialVoiceSourceModeLoading: false
      })
    ).toBe("design");
  });

  it("opens on Upload a sample for a cloned voice, which records no character", () => {
    expect(
      resolveInitialVoiceSourceMode({
        savedVoiceSignature: LIBRARY_VOICE_SIGNATURE,
        savedLibraryVoice: { source: "cloned", character_layer_id: null },
        characterLayerId: THIS_CHARACTER_LAYER_ID,
        hasReusableLibraryVoices: true,
        isInitialVoiceSourceModeLoading: false
      })
    ).toBe("sample");
  });

  it("opens on the library for a voice of unknown source", () => {
    expect(
      resolveInitialVoiceSourceMode({
        savedVoiceSignature: LIBRARY_VOICE_SIGNATURE,
        savedLibraryVoice: { source: null, character_layer_id: null },
        characterLayerId: THIS_CHARACTER_LAYER_ID,
        hasReusableLibraryVoices: true,
        isInitialVoiceSourceModeLoading: false
      })
    ).toBe("library");
  });
});
