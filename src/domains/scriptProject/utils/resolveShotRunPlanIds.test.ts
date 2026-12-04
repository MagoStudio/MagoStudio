import { ShotGenerateResultSchema } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { resolveShotRunPlanIds } from "./resolveShotRunPlanIds";

const result = (overrides: Record<string, unknown>) =>
  ShotGenerateResultSchema.parse({ would_run: [], ...overrides });

describe("resolveShotRunPlanIds", () => {
  it("lists the render plan first, then every re-voice plan", () => {
    expect(
      resolveShotRunPlanIds(
        result({
          plan_id: "render",
          revoiced: [
            { timeline_id: "a", plan_id: "voices-a" },
            { timeline_id: "b", plan_id: null },
            { timeline_id: "c", plan_id: "voices-c" }
          ]
        })
      )
    ).toEqual(["render", "voices-a", "voices-c"]);
  });

  it("is every re-voice plan when nothing was rendered", () => {
    expect(
      resolveShotRunPlanIds(
        result({
          plan_id: null,
          revoiced: [
            { timeline_id: "a", plan_id: "voices-a" },
            { timeline_id: "b", plan_id: "voices-b" }
          ]
        })
      )
    ).toEqual(["voices-a", "voices-b"]);
  });
});
