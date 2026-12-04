import { describe, expect, it } from "vitest";

import { resolveScriptRunStatusLabelKey } from "./resolveScriptRunStatusLabelKey";

describe("resolveScriptRunStatusLabelKey", () => {
  it("reads the script before the first step reports", () => {
    expect(resolveScriptRunStatusLabelKey(null)).toBe(
      "script_project.script_run_status.reading.label"
    );
  });

  it("reads the script while the casting job is being submitted", () => {
    expect(resolveScriptRunStatusLabelKey("submit_script_casting")).toBe(
      "script_project.script_run_status.reading.label"
    );
  });

  it("plans the Assets and Scenes while the casting job runs", () => {
    expect(resolveScriptRunStatusLabelKey("poll_script_casting")).toBe(
      "script_project.script_run_status.planning.label"
    );
  });

  it("creates the Assets and Scenes while the cast becomes project state", () => {
    expect(resolveScriptRunStatusLabelKey("materialise_project_state")).toBe(
      "script_project.script_run_status.creating.label"
    );
  });

  it("falls back to reading the script for a step it does not know", () => {
    expect(resolveScriptRunStatusLabelKey("run_summary")).toBe(
      "script_project.script_run_status.reading.label"
    );
  });
});
