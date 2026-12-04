import { describe, expect, it } from "vitest";

import { buildVoiceSignatureFromLibraryVoice } from "./buildVoiceSignatureFromLibraryVoice";

describe("buildVoiceSignatureFromLibraryVoice", () => {
  it("links the character to the library voice", () => {
    expect(
      buildVoiceSignatureFromLibraryVoice({
        asset_id: "voice-asset",
        name: "Old Tom",
        voice_id: "eleven-id",
        status: "ready"
      })
    ).toEqual({
      provider: "elevenlabs",
      voice_id: "eleven-id",
      library_voice_asset_id: "voice-asset",
      name: "Old Tom",
      preview_url: null
    });
  });

  it("gives no signature for a draft with no voice yet", () => {
    expect(
      buildVoiceSignatureFromLibraryVoice({
        asset_id: "voice-asset",
        name: "Old Tom",
        voice_id: null,
        status: "draft"
      })
    ).toBeNull();
  });
});
