import { afterEach, describe, expect, it } from "vitest";

import { readCssColorTokenValues } from "./readCssColorTokenValues";

describe("readCssColorTokenValues", () => {
  afterEach(() => document.documentElement.removeAttribute("style"));

  it("reads each colour token from the page, in the order asked", () => {
    document.documentElement.style.setProperty(
      "--color-painting-100",
      " #c46926"
    );
    document.documentElement.style.setProperty(
      "--color-painting-fade",
      "rgba(71, 62, 54, 0.25)"
    );

    expect(readCssColorTokenValues(["painting-fade", "painting-100"])).toEqual([
      "rgba(71, 62, 54, 0.25)",
      "#c46926"
    ]);
  });
});
