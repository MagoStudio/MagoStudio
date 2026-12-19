import { ShortPipeline } from "@schemas/short";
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
  { isShortVideoBeingMade = false } = {}
) =>
  resolveShortAgentActivity({
    isShortBeingCreated: false,
    isChatReplyPending: false,
    isShortVideoBeingMade,
    shortPipeline
  });

describe("resolveShortAgentActivity", () => {
  it("writes the script while the short is being created", () => {
    expect(
      resolveShortAgentActivity({
        isShortBeingCreated: true,
        isChatReplyPending: false,
        isShortVideoBeingMade: false,
        shortPipeline: undefined
      })
    ).toBe("writingScript");
  });

  it("follows the running stage", () => {
    expect(resolveFor(runningAt("script"))).toBe("writingScript");
    expect(resolveFor(runningAt("cast"))).toBe("castingScript");
    expect(resolveFor(runningAt("images"))).toBe("creatingAssets");
    expect(
      resolveFor(runningAt("scenes"), { isShortVideoBeingMade: true })
    ).toBe("generatingVideo");
    expect(resolveFor(runningAt("export"))).toBe("combiningScenes");
    expect(resolveFor(runningAt("upscale"))).toBe("upscalingVideo");
  });

  it("connects the assets to the scenes, not generating, before the video is started", () => {
    expect(resolveFor(runningAt("scenes"))).toBe("connectingAssetsToScenes");
  });

  it("thinks while the chat reply is pending and nothing runs", () => {
    expect(
      resolveShortAgentActivity({
        isShortBeingCreated: false,
        isChatReplyPending: true,
        isShortVideoBeingMade: false,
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
