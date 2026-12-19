import { describe, expect, it } from "vitest";

import { buildShortScriptTagColorClassNames } from "./buildShortScriptTagColorClassNames";

describe("buildShortScriptTagColorClassNames", () => {
  it("gives each character its own colour, places and objects a shared one", () => {
    const colors = buildShortScriptTagColorClassNames([
      { name: "Kitchen", kind: "place", description: "" },
      { name: "Rex", kind: "character", description: "" },
      { name: "Bone", kind: "object", description: "" },
      { name: "Bolt", kind: "character", description: "" }
    ]);
    expect(Object.fromEntries(colors)).toEqual({
      Kitchen: "text-glyph-secondary",
      Rex: "text-code-100",
      Bone: "text-glyph-tertiary",
      Bolt: "text-code-200"
    });
  });
});
