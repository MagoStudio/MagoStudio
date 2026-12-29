import { ShortMode, ShortPipeline } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { resolveShortAgentActivity } from "./resolveShortAgentActivity";

const runningAt = (stage: ShortPipeline["stage"]): ShortPipeline => ({
  plan_id: "plan-1",
  stage,
  status: "running",
  error: null
});

const resolveFor = (
  shortPipeline: ShortPipeline | undefined,
  {
    isShortVideoBeingRendered = false,
    shortMode = "auto",
    areNewAssetsAskedFor = false
  }: {
    isShortVideoBeingRendered?: boolean;
    shortMode?: ShortMode;
    areNewAssetsAskedFor?: boolean;
  } = {}
) =>
  resolveShortAgentActivity({
    isShortBeingCreated: false,
    isChatReplyPending: false,
    isShortVideoBeingRendered,
    shortMode,
    areNewAssetsAskedFor,
    shortPipeline
  });

describe("resolveShortAgentActivity", () => {
  it("writes the script while the short is being created", () => {
    expect(
      resolveShortAgentActivity({
        isShortBeingCreated: true,
        isChatReplyPending: false,
        isShortVideoBeingRendered: false,
        shortMode: "auto",
        shortPipeline: undefined
      })
    ).toBe("writingScript");
  });

  it("follows the running stage", () => {
    expect(resolveFor(runningAt("script"))).toBe("writingScript");
    expect(resolveFor(runningAt("cast"))).toBe("castingScript");
    expect(resolveFor(runningAt("images"))).toBe("creatingAssets");
    expect(resolveFor(runningAt("scenes"))).toBe("generatingVideo");
    expect(resolveFor(runningAt("export"))).toBe("combiningScenes");
    expect(resolveFor(runningAt("upscale"))).toBe("upscalingVideo");
  });

  it("generates new assets at the images stage only when a change asked for them", () => {
    const newAssets = { areNewAssetsAskedFor: true };
    expect(resolveFor(runningAt("images"), newAssets)).toBe(
      "generatingNewAssets"
    );
    expect(resolveFor(runningAt("cast"), newAssets)).toBe("castingScript");
    expect(
      resolveFor({ ...runningAt("images"), status: "done" }, newAssets)
    ).toBeUndefined();
  });

  it("generates the video for the whole scenes stage in Auto-approve, before any render too", () => {
    expect(
      resolveFor(runningAt("scenes"), { isShortVideoBeingRendered: false })
    ).toBe("generatingVideo");
    expect(
      resolveFor(runningAt("scenes"), { isShortVideoBeingRendered: true })
    ).toBe("generatingVideo");
  });

  it("prepares the scenes, not generating, while a manual short waits to ask for the render", () => {
    expect(
      resolveFor(runningAt("scenes"), {
        shortMode: "manual",
        isShortVideoBeingRendered: false
      })
    ).toBe("preparingScenes");
  });

  it("generates the video in a manual short once the approved render runs", () => {
    expect(
      resolveFor(runningAt("scenes"), {
        shortMode: "manual",
        isShortVideoBeingRendered: true
      })
    ).toBe("generatingVideo");
  });

  it("thinks while the chat reply is pending and nothing runs", () => {
    expect(
      resolveShortAgentActivity({
        isShortBeingCreated: false,
        isChatReplyPending: true,
        isShortVideoBeingRendered: false,
        shortMode: "auto",
        shortPipeline: { ...runningAt(null), status: "done" }
      })
    ).toBe("thinking");
  });

  it("shows nothing once the run stops", () => {
    expect(resolveFor({ ...runningAt("export"), status: "done" })).toBe(
      undefined
    );
    expect(resolveFor({ ...runningAt("scenes"), status: "failed" })).toBe(
      undefined
    );
    expect(
      resolveFor({ ...runningAt("scenes"), status: "awaiting_approval" })
    ).toBe(undefined);
    expect(resolveFor(undefined)).toBe(undefined);
  });
});
