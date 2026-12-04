import { ProjectSoundtrackSchema } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { SOUNDTRACK_POLL_INTERVAL_MS } from "../constants";

import { resolveSoundtrackPollIntervalMs } from "./resolveSoundtrackPollIntervalMs";

const soundtrackWithStatuses = (statuses: string[]) =>
  ProjectSoundtrackSchema.parse({
    gain_db: -14,
    gain_db_min: -30,
    gain_db_max: 0,
    min_duration_s: 3,
    max_duration_s: 600,
    max_prompt_chars: 2000,
    credits: 1,
    versions: statuses.map((status, index) => ({
      asset_id: `asset-${index}`,
      number: index + 1,
      status
    }))
  });

describe("resolveSoundtrackPollIntervalMs", () => {
  it("polls while a version is still composing", () => {
    expect(
      resolveSoundtrackPollIntervalMs(
        soundtrackWithStatuses(["ready", "pending"])
      )
    ).toBe(SOUNDTRACK_POLL_INTERVAL_MS);
  });

  it("stops once every version has finished", () => {
    expect(
      resolveSoundtrackPollIntervalMs(
        soundtrackWithStatuses(["ready", "failed"])
      )
    ).toBe(false);
  });

  it("does not poll before the state has loaded", () => {
    expect(resolveSoundtrackPollIntervalMs(undefined)).toBe(false);
  });
});
