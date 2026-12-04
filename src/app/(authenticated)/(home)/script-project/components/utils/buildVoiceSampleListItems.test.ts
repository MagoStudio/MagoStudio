import { VoiceSample } from "@schemas/voiceLibrary";
import { describe, expect, test } from "vitest";

import { buildVoiceSampleListItems } from "./buildVoiceSampleListItems";

const storedSample = (overrides: Partial<VoiceSample>): VoiceSample => ({
  asset_id: "sample-1",
  name: "take-1.mp3",
  status: "ready",
  speech_s: 12.4,
  speakers: [{ speaker_id: "speaker_0" }],
  url: "https://example.test/take-1.mp3",
  ...overrides
});

describe("buildVoiceSampleListItems", () => {
  test("a ready stored sample shows its speech, speakers and playback url", () => {
    expect(
      buildVoiceSampleListItems({
        storedSamples: [storedSample({})],
        inFlightUploads: []
      })
    ).toEqual([
      {
        sampleId: "sample-1",
        fileName: "take-1.mp3",
        status: "ready",
        speechSeconds: 12.4,
        speakerCount: 1,
        playbackUrl: "https://example.test/take-1.mp3"
      }
    ]);
  });

  test("a failed stored sample is unreadable", () => {
    const [item] = buildVoiceSampleListItems({
      storedSamples: [storedSample({ status: "failed", speech_s: null })],
      inFlightUploads: []
    });
    expect(item?.status).toBe("unreadable");
    expect(item?.speechSeconds).toBeNull();
  });

  test("a stored sample still awaiting its file takes the phase of its upload", () => {
    const [item] = buildVoiceSampleListItems({
      storedSamples: [storedSample({ status: "pending_upload", url: null })],
      inFlightUploads: [
        {
          uploadId: "upload-1",
          fileName: "take-1.mp3",
          phase: "listening",
          sampleAssetId: "sample-1"
        }
      ]
    });
    expect(item?.status).toBe("listening");
  });

  test("a stored sample awaiting a file nobody is uploading is unreadable", () => {
    const [item] = buildVoiceSampleListItems({
      storedSamples: [storedSample({ status: "pending_upload", url: null })],
      inFlightUploads: []
    });
    expect(item?.status).toBe("unreadable");
  });

  test("uploads the voice does not list yet come after the stored samples", () => {
    const items = buildVoiceSampleListItems({
      storedSamples: [storedSample({})],
      inFlightUploads: [
        {
          uploadId: "upload-2",
          fileName: "take-2.wav",
          phase: "uploading",
          sampleAssetId: null
        },
        {
          uploadId: "upload-3",
          fileName: "take-3.wav",
          phase: "listening",
          sampleAssetId: "sample-3"
        }
      ]
    });
    expect(items.map(({ sampleId, status }) => ({ sampleId, status }))).toEqual(
      [
        { sampleId: "sample-1", status: "ready" },
        { sampleId: "upload-2", status: "uploading" },
        { sampleId: "sample-3", status: "listening" }
      ]
    );
  });
});
