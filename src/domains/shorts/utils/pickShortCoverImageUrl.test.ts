import { ShortCastMember, ShortScene } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { pickShortCoverImageUrl } from "./pickShortCoverImageUrl";

const buildScene = (posterUrl: string | null): ShortScene => ({
  number: 1,
  timeline_id: "timeline-1",
  sequence_id: 1,
  heading: null,
  url: null,
  poster_url: posterUrl,
  status: "ready",
  error: null,
  duration_s: 20
});

const buildCastMember = (imageUrl: string | null): ShortCastMember => ({
  token: "hero",
  name: "Hero",
  kind: "character",
  prompt: null,
  url: imageUrl,
  status: "ready"
});

describe("pickShortCoverImageUrl", () => {
  it("takes the first scene poster", () => {
    expect(
      pickShortCoverImageUrl({
        scenes: [buildScene(null), buildScene("https://poster-2.jpg")],
        cast: [buildCastMember("https://hero.jpg")]
      })
    ).toBe("https://poster-2.jpg");
  });

  it("takes the first cast image before any scene is rendered", () => {
    expect(
      pickShortCoverImageUrl({
        scenes: [buildScene(null)],
        cast: [buildCastMember(null), buildCastMember("https://hero.jpg")]
      })
    ).toBe("https://hero.jpg");
  });

  it("has no cover without any image", () => {
    expect(pickShortCoverImageUrl({ scenes: [], cast: [] })).toBeNull();
    expect(pickShortCoverImageUrl(undefined)).toBeNull();
  });
});
