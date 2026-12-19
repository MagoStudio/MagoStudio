import { ShortCastMember } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { isShortCastMemberPictureBeingDrawn } from "./isShortCastMemberPictureBeingDrawn";

const buildCastMember = (
  status: ShortCastMember["status"]
): ShortCastMember => ({
  token: "peach",
  name: "Peach",
  kind: "character",
  prompt: null,
  url: null,
  status
});

describe("isShortCastMemberPictureBeingDrawn", () => {
  it("is true while the picture waits or renders", () => {
    expect(isShortCastMemberPictureBeingDrawn(buildCastMember("waiting"))).toBe(
      true
    );
    expect(
      isShortCastMemberPictureBeingDrawn(buildCastMember("rendering"))
    ).toBe(true);
  });

  it("is false once the picture is ready or failed", () => {
    expect(isShortCastMemberPictureBeingDrawn(buildCastMember("ready"))).toBe(
      false
    );
    expect(isShortCastMemberPictureBeingDrawn(buildCastMember("failed"))).toBe(
      false
    );
  });
});
