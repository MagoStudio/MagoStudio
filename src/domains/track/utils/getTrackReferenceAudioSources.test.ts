import { createLayer } from "@tests/factories/layer";
import { expect, it } from "vitest";

import { getTrackReferenceAudioSources } from "./getTrackReferenceAudioSources";

const firstClip = { asset_id: "clip-1", type: "reference_audio" as const };
const secondClip = { asset_id: "clip-2", type: "reference_audio" as const };

it("reads a take's clips in order", () => {
  const track = createLayer();
  track.clips[0].asset.data.data = {
    sources: { audios: [secondClip, firstClip] }
  };
  expect(getTrackReferenceAudioSources(track)).toEqual([secondClip, firstClip]);
});

it("recovers a finalized take's clips from its layer after the draft is deleted", () => {
  const final = createLayer({
    data: { draftReferenceAudioAssetIds: ["clip-1", "clip-2"] }
  });
  final.clips[0].asset.data.data = {};
  expect(getTrackReferenceAudioSources(final)).toEqual([firstClip, secondClip]);
});

it("recovers a finalized take's clips from its draft", () => {
  const final = createLayer();
  final.clips[0].asset.data.data = {};
  const draft = createLayer();
  draft.clips[0].asset.data.data = { sources: { audios: [firstClip] } };
  expect(getTrackReferenceAudioSources(final, draft)).toEqual([firstClip]);
});

it("is empty for a take without clips", () => {
  const track = createLayer();
  track.clips[0].asset.data.data = {};
  expect(getTrackReferenceAudioSources(track)).toEqual([]);
});
