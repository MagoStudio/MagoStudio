import { describe, expect, test } from "vitest";

import { sumUsableVoiceSampleSpeechSeconds } from "./sumUsableVoiceSampleSpeechSeconds";

describe("sumUsableVoiceSampleSpeechSeconds", () => {
  test("adds the speech of every ready sample with one speaker", () => {
    expect(
      sumUsableVoiceSampleSpeechSeconds([
        { status: "ready", speakerCount: 1, speechSeconds: 12 },
        { status: "ready", speakerCount: 1, speechSeconds: 6.5 }
      ])
    ).toBe(18.5);
  });

  test("leaves out a sample with more than one speaker", () => {
    expect(
      sumUsableVoiceSampleSpeechSeconds([
        { status: "ready", speakerCount: 1, speechSeconds: 12 },
        { status: "ready", speakerCount: 2, speechSeconds: 40 }
      ])
    ).toBe(12);
  });

  test("leaves out samples that are not ready", () => {
    expect(
      sumUsableVoiceSampleSpeechSeconds([
        { status: "uploading", speakerCount: 0, speechSeconds: null },
        { status: "listening", speakerCount: 0, speechSeconds: null },
        { status: "unreadable", speakerCount: 0, speechSeconds: null },
        { status: "ready", speakerCount: 1, speechSeconds: 9 }
      ])
    ).toBe(9);
  });

  test("counts a ready sample without measured speech as none", () => {
    expect(
      sumUsableVoiceSampleSpeechSeconds([
        { status: "ready", speakerCount: 1, speechSeconds: null }
      ])
    ).toBe(0);
  });

  test("no samples hold no speech", () => {
    expect(sumUsableVoiceSampleSpeechSeconds([])).toBe(0);
  });
});
