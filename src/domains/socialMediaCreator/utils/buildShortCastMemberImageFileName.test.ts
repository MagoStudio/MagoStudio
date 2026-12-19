import { describe, expect, it } from "vitest";

import { buildShortCastMemberImageFileName } from "./buildShortCastMemberImageFileName";

describe("buildShortCastMemberImageFileName", () => {
  it("keeps the image's own extension from a signed link", () => {
    expect(
      buildShortCastMemberImageFileName({
        castMemberName: "Mittens",
        castMemberImageUrl:
          "https://bucket.s3.amazonaws.com/sheets/abc.JPEG?X-Amz-Signature=1.png"
      })
    ).toBe("Mittens.jpeg");
  });

  it("falls back to png when the link names no image type", () => {
    expect(
      buildShortCastMemberImageFileName({
        castMemberName: "The lighthouse",
        castMemberImageUrl: "https://cdn.example.com/assets/123"
      })
    ).toBe("The lighthouse.png");
  });

  it("replaces characters a file name cannot hold", () => {
    expect(
      buildShortCastMemberImageFileName({
        castMemberName: "Cat/Dog: friends",
        castMemberImageUrl: "https://cdn.example.com/a.webp"
      })
    ).toBe("Cat_Dog_ friends.webp");
  });

  it("names a cast member without a name", () => {
    expect(
      buildShortCastMemberImageFileName({
        castMemberName: "  ",
        castMemberImageUrl: "not a url"
      })
    ).toBe("cast-member.png");
  });
});
