import { describe, expect, it } from "vitest";

import { isShortScriptSource } from "./isShortScriptSource";

describe("isShortScriptSource", () => {
  it("knows a pasted script from an idea the way the backend does", () => {
    expect(isShortScriptSource("a viral cat video for Christmas")).toBe(false);
    expect(isShortScriptSource("Title\n\nINT. KITCHEN — NIGHT\n\nA cat.")).toBe(
      true
    );
    expect(isShortScriptSource('MIA: "Mine."\nLEO (dry): "Says who?"')).toBe(
      true
    );
    expect(isShortScriptSource('MIA: "Mine." and a cat')).toBe(false);
  });
});
