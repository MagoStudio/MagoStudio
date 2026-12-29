import { describe, expect, it } from "vitest";

import { pickVideoModelLabelKey } from "./pickVideoModelLabelKey";

describe("pickVideoModelLabelKey", () => {
  it("finds the name of every model a short can be rendered on", () => {
    expect(pickVideoModelLabelKey("happy_wan")).toBe(
      "script_project.shot_render_engine_happy_wan.label"
    );
    expect(pickVideoModelLabelKey("minimax_h3_max")).toBe(
      "script_project.shot_render_engine_minimax_h3_max.label"
    );
    expect(pickVideoModelLabelKey("runmux_seedance_2_5_flash")).toBe(
      "script_project.shot_render_engine_runmux_seedance_2_5_flash.label"
    );
  });

  it("has no name for a missing or unknown model", () => {
    expect(pickVideoModelLabelKey(null)).toBeNull();
    expect(pickVideoModelLabelKey("a_future_model")).toBeNull();
  });
});
