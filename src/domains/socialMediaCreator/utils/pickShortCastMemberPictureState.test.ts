import { ShortCastMember } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { pickShortCastMemberPictureState } from "./pickShortCastMemberPictureState";

const buildCastMember = (
  castMember: Pick<ShortCastMember, "url" | "status">
): ShortCastMember => ({
  token: "peach",
  name: "Peach",
  kind: "character",
  prompt: null,
  ...castMember
});

const PICTURE_URL = "https://assets.example/peach.jpg";

describe("pickShortCastMemberPictureState", () => {
  it("waits with an empty card until the picture starts", () => {
    expect(
      pickShortCastMemberPictureState({
        castMember: buildCastMember({ url: null, status: "waiting" }),
        isPictureFromFirstCast: true
      })
    ).toBe("waiting");
  });

  it("draws with the gradient while the first picture renders", () => {
    expect(
      pickShortCastMemberPictureState({
        castMember: buildCastMember({ url: null, status: "rendering" }),
        isPictureFromFirstCast: true
      })
    ).toBe("beingDrawn");
  });

  it("shows the picture once it is drawn", () => {
    expect(
      pickShortCastMemberPictureState({
        castMember: buildCastMember({ url: PICTURE_URL, status: "ready" }),
        isPictureFromFirstCast: true
      })
    ).toBe("drawn");
  });

  it("keeps a first-cast picture while it renders again", () => {
    expect(
      pickShortCastMemberPictureState({
        castMember: buildCastMember({ url: PICTURE_URL, status: "rendering" }),
        isPictureFromFirstCast: true
      })
    ).toBe("drawn");
  });

  it("draws with the gradient over an old picture a change is redrawing", () => {
    expect(
      pickShortCastMemberPictureState({
        castMember: buildCastMember({ url: PICTURE_URL, status: "waiting" }),
        isPictureFromFirstCast: false
      })
    ).toBe("beingDrawn");
  });

  it("marks a picture that failed with nothing to show", () => {
    expect(
      pickShortCastMemberPictureState({
        castMember: buildCastMember({ url: null, status: "failed" }),
        isPictureFromFirstCast: true
      })
    ).toBe("failed");
  });
});
