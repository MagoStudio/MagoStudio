import { describe, expect, it } from "vitest";

import { isLocalShotsSetupReady } from "./isLocalShotsSetupReady";

const slowFileWithStatus = (status: "installed" | "missing") => ({
  installKind: "model" as const,
  name: "slow.safetensors",
  url: "https://example.com/slow.safetensors",
  status
});

describe("isLocalShotsSetupReady", () => {
  it("allows Fast rendering without the Slow files", () => {
    expect(
      isLocalShotsSetupReady(
        { ready: true, highQuality: [slowFileWithStatus("missing")] },
        4
      )
    ).toBe(true);
  });

  it("requires the Slow files for Slow rendering", () => {
    expect(
      isLocalShotsSetupReady(
        { ready: true, highQuality: [slowFileWithStatus("missing")] },
        8
      )
    ).toBe(false);
    expect(
      isLocalShotsSetupReady(
        { ready: true, highQuality: [slowFileWithStatus("installed")] },
        8
      )
    ).toBe(true);
  });

  it("blocks rendering when the minimum setup is missing", () => {
    expect(isLocalShotsSetupReady({ ready: false, highQuality: [] }, 4)).toBe(
      false
    );
  });
});
