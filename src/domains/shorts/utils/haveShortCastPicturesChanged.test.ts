import { Short, ShortCastMember } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { haveShortCastPicturesChanged } from "./haveShortCastPicturesChanged";

const CAPTAIN_BEING_REDRAWN: ShortCastMember = {
  token: "captain",
  name: "Captain Mara",
  kind: "character",
  prompt: null,
  url: "https://example.com/captain-old.png",
  asset_id: "captain-old",
  status: "rendering"
};

const buildShortWithCast = (cast: ShortCastMember[]) => ({ cast }) as Short;

describe("haveShortCastPicturesChanged", () => {
  it("is false on the first load of the short", () => {
    expect(
      haveShortCastPicturesChanged(
        undefined,
        buildShortWithCast([CAPTAIN_BEING_REDRAWN])
      )
    ).toBe(false);
  });

  it("is false when every cast picture is the same", () => {
    expect(
      haveShortCastPicturesChanged(
        buildShortWithCast([CAPTAIN_BEING_REDRAWN]),
        buildShortWithCast([{ ...CAPTAIN_BEING_REDRAWN }])
      )
    ).toBe(false);
  });

  it("is true when a redrawn picture is ready", () => {
    expect(
      haveShortCastPicturesChanged(
        buildShortWithCast([CAPTAIN_BEING_REDRAWN]),
        buildShortWithCast([
          {
            ...CAPTAIN_BEING_REDRAWN,
            asset_id: "captain-new",
            url: "https://example.com/captain-new.png",
            status: "ready"
          }
        ])
      )
    ).toBe(true);
  });

  it("is true when a cast member is added", () => {
    expect(
      haveShortCastPicturesChanged(
        buildShortWithCast([]),
        buildShortWithCast([CAPTAIN_BEING_REDRAWN])
      )
    ).toBe(true);
  });
});
