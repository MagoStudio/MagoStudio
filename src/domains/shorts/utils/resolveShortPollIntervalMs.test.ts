import type { Short, ShortPipelineStatus } from "@schemas/short";
import { describe, expect, it } from "vitest";

import {
  resolveShortPollIntervalMs,
  SHORT_POLL_INTERVAL_IN_HIDDEN_TAB_MS,
  SHORT_POLL_INTERVAL_MS,
  SHORT_POLL_INTERVAL_WHILE_SERVER_UNREACHABLE_MS
} from "./resolveShortPollIntervalMs";

const shortWithStatus = (status: ShortPipelineStatus): Short => ({
  project_id: "p1",
  name: "Lighthouse",
  prompt: "a lighthouse keeper finds a bottle",
  source: "a lighthouse keeper finds a bottle",
  script: null,
  target_duration_s: null,
  warnings: [],
  pipeline: { plan_id: "plan1", stage: "cast", status, error: null },
  cast: [],
  scenes: [],
  approval: null,
  final: null,
  reference_images: []
});

describe("resolveShortPollIntervalMs", () => {
  it("polls while the pipeline is running", () => {
    expect(
      resolveShortPollIntervalMs({
        short: shortWithStatus("running"),
        hasLatestShortCheckFailed: false,
        isBrowserTabHidden: false
      })
    ).toBe(SHORT_POLL_INTERVAL_MS);
  });

  it("polls less often while the browser tab is hidden", () => {
    expect(
      resolveShortPollIntervalMs({
        short: shortWithStatus("running"),
        hasLatestShortCheckFailed: false,
        isBrowserTabHidden: true
      })
    ).toBe(SHORT_POLL_INTERVAL_IN_HIDDEN_TAB_MS);
  });

  it("keeps polling, less often, after a check of a running pipeline failed", () => {
    expect(
      resolveShortPollIntervalMs({
        short: shortWithStatus("running"),
        hasLatestShortCheckFailed: true,
        isBrowserTabHidden: false
      })
    ).toBe(SHORT_POLL_INTERVAL_WHILE_SERVER_UNREACHABLE_MS);
  });

  it.each(["done", "failed", "paused", "idle", "awaiting_approval"] as const)(
    "stops polling once the pipeline is %s",
    (status) => {
      expect(
        resolveShortPollIntervalMs({
          short: shortWithStatus(status),
          hasLatestShortCheckFailed: false,
          isBrowserTabHidden: false
        })
      ).toBe(false);
      expect(
        resolveShortPollIntervalMs({
          short: shortWithStatus(status),
          hasLatestShortCheckFailed: true,
          isBrowserTabHidden: false
        })
      ).toBe(false);
    }
  );

  it("does not poll before the short has loaded", () => {
    expect(
      resolveShortPollIntervalMs({
        short: undefined,
        hasLatestShortCheckFailed: false,
        isBrowserTabHidden: false
      })
    ).toBe(false);
  });
});
