import { LibraryVoice } from "@schemas/voiceLibrary";
import { describe, expect, it } from "vitest";

import { listReusableLibraryVoices } from "./listReusableLibraryVoices";

const buildLibraryVoice = (
  libraryVoice: Partial<LibraryVoice> & Pick<LibraryVoice, "asset_id">
): LibraryVoice => ({
  name: libraryVoice.asset_id,
  voice_id: `eleven-${libraryVoice.asset_id}`,
  status: "ready",
  ...libraryVoice
});

describe("listReusableLibraryVoices", () => {
  it("keeps every voice that can speak, in the backend's order", () => {
    const designedVoice = buildLibraryVoice({
      asset_id: "aomori",
      source: "designed"
    });
    const clonedVoice = buildLibraryVoice({
      asset_id: "reyes",
      source: "cloned"
    });

    expect(listReusableLibraryVoices([designedVoice, clonedVoice])).toEqual([
      designedVoice,
      clonedVoice
    ]);
  });

  it("leaves out a cloned voice still collecting samples", () => {
    const draftClonedVoice = buildLibraryVoice({
      asset_id: "draft",
      source: "cloned",
      status: "draft",
      voice_id: null
    });

    expect(listReusableLibraryVoices([draftClonedVoice])).toEqual([]);
  });

  it("leaves out a designed voice with no chosen preview", () => {
    const designedVoiceWithoutPin = buildLibraryVoice({
      asset_id: "unpinned",
      source: "designed",
      voice_id: undefined
    });

    expect(listReusableLibraryVoices([designedVoiceWithoutPin])).toEqual([]);
  });
});
