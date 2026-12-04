import {
  ProjectSoundtrackSchema,
  SoundtrackVersionSchema
} from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { withSoundtrackVersionAdded } from "./withSoundtrackVersionAdded";

const soundtrack = ProjectSoundtrackSchema.parse({
  gain_db: -14,
  gain_db_min: -30,
  gain_db_max: 0,
  min_duration_s: 3,
  max_duration_s: 600,
  max_prompt_chars: 2000,
  credits: 1,
  versions: [{ asset_id: "asset-1", number: 1, status: "ready" }]
});

const pendingVersion = SoundtrackVersionSchema.parse({
  asset_id: "asset-2",
  number: 2,
  status: "pending"
});

describe("withSoundtrackVersionAdded", () => {
  it("adds a just-composed version so it shows straight away", () => {
    expect(
      withSoundtrackVersionAdded(soundtrack, pendingVersion).versions.map(
        (version) => version.asset_id
      )
    ).toEqual(["asset-1", "asset-2"]);
  });

  it("does not list a reused version twice", () => {
    const withPending = withSoundtrackVersionAdded(soundtrack, pendingVersion);

    expect(withSoundtrackVersionAdded(withPending, pendingVersion)).toBe(
      withPending
    );
  });
});
