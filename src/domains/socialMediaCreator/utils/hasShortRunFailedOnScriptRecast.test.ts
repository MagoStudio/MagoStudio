import { ShortPipeline } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { hasShortRunFailedOnScriptRecast } from "./hasShortRunFailedOnScriptRecast";

const buildPipeline = (
  pipeline: Pick<ShortPipeline, "status" | "error">
): ShortPipeline => ({ plan_id: "plan", stage: "cast", ...pipeline });

const RECAST_REFUSED_ERROR =
  "API error 409 POST /projects/project-id/script: {'message': 'This project already has shots; casting a script into it again is disabled'}";

describe("hasShortRunFailedOnScriptRecast", () => {
  it("is true when the backend refused to cast the script again", () => {
    expect(
      hasShortRunFailedOnScriptRecast(
        buildPipeline({ status: "failed", error: RECAST_REFUSED_ERROR })
      )
    ).toBe(true);
  });

  it("is false for another failure", () => {
    expect(
      hasShortRunFailedOnScriptRecast(
        buildPipeline({ status: "failed", error: "Scene 2 failed to render" })
      )
    ).toBe(false);
  });

  it("is false while the run is not failed", () => {
    expect(
      hasShortRunFailedOnScriptRecast(
        buildPipeline({ status: "paused", error: RECAST_REFUSED_ERROR })
      )
    ).toBe(false);
  });
});
