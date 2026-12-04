import { describe, expect, it } from "vitest";

import { resolveSheetRenderBlockedReasonKey } from "./resolveSheetRenderBlockedReasonKey";

describe("resolveSheetRenderBlockedReasonKey", () => {
  it("names an upload in progress", () => {
    expect(
      resolveSheetRenderBlockedReasonKey({ isUploadingReference: true })
    ).toBe("script_project.render_blocked_reference_uploading.label");
  });

  it("names nothing when nothing blocks the render", () => {
    expect(
      resolveSheetRenderBlockedReasonKey({ isUploadingReference: false })
    ).toBe(null);
  });
});
