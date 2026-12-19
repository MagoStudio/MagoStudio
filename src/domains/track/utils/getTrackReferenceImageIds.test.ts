import { createLayer } from "@tests/factories/layer";
import { expect, it } from "vitest";

import { getTrackReferenceImageIds } from "./getTrackReferenceImageIds";

it("preserves reference image order and supports older drafts with image_ids", () => {
  const track = createLayer();
  const render_settings = { magov2: { image_ids: ["second", "first"] } };
  track.clips[0].asset.data.data = { render_settings };
  expect(getTrackReferenceImageIds(track)).toEqual(["second", "first"]);
  track.clips[0].asset.data.data.sources = {
    images: [
      { type: "reference_frame", asset_id: "b" },
      { type: "reference_frame", asset_id: "a" }
    ]
  };
  expect(getTrackReferenceImageIds(track)).toEqual(["b", "a"]);
});

it("recovers references for finalized takes after the draft is deleted and for older finals with their draft", () => {
  const final = createLayer({ data: { draftReferenceImageIds: ["b", "a"] } });
  final.clips[0].asset.data.data = {};
  expect(getTrackReferenceImageIds(final)).toEqual(["b", "a"]);
  const draft = createLayer();
  draft.clips[0].asset.data.data = {
    render_settings: { magov2: { image_ids: ["legacy"] } }
  };
  delete final.data.draftReferenceImageIds;
  expect(getTrackReferenceImageIds(final, draft)).toEqual(["legacy"]);
});
