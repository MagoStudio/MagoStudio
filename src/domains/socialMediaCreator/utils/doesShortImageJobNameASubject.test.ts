import { describe, expect, it } from "vitest";

import { doesShortImageJobNameASubject } from "./doesShortImageJobNameASubject";

describe("doesShortImageJobNameASubject", () => {
  it("is true only for the jobs that tie an image to a character, place or object", () => {
    expect(doesShortImageJobNameASubject("use_as_is")).toBe(true);
    expect(doesShortImageJobNameASubject("draw_from")).toBe(true);
    expect(doesShortImageJobNameASubject("style")).toBe(false);
    expect(doesShortImageJobNameASubject("idea_only")).toBe(false);
    expect(doesShortImageJobNameASubject(null)).toBe(false);
  });
});
