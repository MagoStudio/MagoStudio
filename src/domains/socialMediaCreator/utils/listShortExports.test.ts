import { Short } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { listShortExports } from "./listShortExports";

const finalVideo = {
  asset_id: "asset-2",
  url: "https://signed.example/video.mp4",
  stale: false
};

const buildShort = (exportFields: Partial<Short>) =>
  ({ final: null, ...exportFields }) as Short;

describe("listShortExports", () => {
  it("lists nothing before the short loads", () => {
    expect(listShortExports(undefined)).toEqual([]);
  });

  it("lists every combined video the backend returns", () => {
    const shortExports = [
      {
        asset_id: "asset-1",
        plan_id: null,
        variant: null,
        url: "https://signed.example/video-1.mp4",
        thumbnail_url: "https://signed.example/thumb.jpg",
        message_id: "message-3",
        created_at: null
      }
    ];

    expect(
      listShortExports(buildShort({ final: finalVideo, exports: shortExports }))
    ).toBe(shortExports);
  });

  it("lists the latest combined video alone, after the first idea, from a backend with no exports list", () => {
    expect(listShortExports(buildShort({ final: finalVideo }))).toEqual([
      {
        asset_id: "asset-2",
        plan_id: null,
        variant: null,
        url: "https://signed.example/video.mp4",
        thumbnail_url: null,
        message_id: null,
        created_at: null
      }
    ]);
  });

  it("lists nothing when the latest combined video has no link", () => {
    expect(
      listShortExports(buildShort({ final: { ...finalVideo, url: null } }))
    ).toEqual([]);
  });

  it("lists nothing when the short has no combined video yet", () => {
    expect(listShortExports(buildShort({}))).toEqual([]);
  });
});
