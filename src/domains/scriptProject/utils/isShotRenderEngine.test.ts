import { describe, expect, it } from "vitest";

import { isShotRenderEngine } from "./isShotRenderEngine";

describe("isShotRenderEngine", () => {
  it("accepts an engine a Shot renders on", () => {
    expect(isShotRenderEngine("runmux_seedance_2_5_flash")).toBe(true);
    expect(isShotRenderEngine("v9.1.0")).toBe(true);
  });

  it("refuses anything else", () => {
    expect(isShotRenderEngine("v3.4.0")).toBe(false);
    expect(isShotRenderEngine(null)).toBe(false);
  });
});
