import { describe, expect, it } from "vitest";

import { isGenerateVideoProjectPathname } from "./isGenerateVideoProjectPathname";

describe("isGenerateVideoProjectPathname", () => {
  it.each(["/generate-video/", "/generate-video"])(
    "is true on the page that edits a Text to Video Project (%s)",
    (pathname) => {
      expect(isGenerateVideoProjectPathname(pathname)).toBe(true);
    }
  );

  it.each(["/generate-video/projects/", "/project/", "/"])(
    "is false elsewhere (%s)",
    (pathname) => {
      expect(isGenerateVideoProjectPathname(pathname)).toBe(false);
    }
  );
});
