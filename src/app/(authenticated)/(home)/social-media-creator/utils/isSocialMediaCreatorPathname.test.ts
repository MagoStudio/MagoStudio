import { describe, expect, it } from "vitest";

import { isSocialMediaCreatorPathname } from "./isSocialMediaCreatorPathname";

describe("isSocialMediaCreatorPathname", () => {
  it("covers the creator page and its projects list", () => {
    expect(isSocialMediaCreatorPathname("/social-media-creator/")).toBe(true);
    expect(
      isSocialMediaCreatorPathname("/social-media-creator/projects/")
    ).toBe(true);
  });

  it("leaves other pages out", () => {
    expect(isSocialMediaCreatorPathname("/script-project/")).toBe(false);
  });
});
