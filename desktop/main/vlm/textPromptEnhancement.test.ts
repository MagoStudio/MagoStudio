import { describe, expect, it, vi } from "vitest";

import { entityDescriptionPrompt } from "./prompts/entityDescription";
import {
  enhanceLocalPrompt,
  filmContext,
  trimSoundtrackPrompt
} from "./textPromptEnhancement";

const snapshot = {
  state: {
    shots: [
      {
        timeline_id: "second",
        shot_index: 3,
        duration_s: 4,
        video_prompt: "A bell rings."
      },
      {
        timeline_id: "first",
        shot_index: 0,
        heading: "  INT.   SHOP ",
        duration_s: 10,
        action: "They talk.",
        dialogue: [{ line: "Hi" }]
      },
      { shot_index: 1, hidden: true, duration_s: 8 },
      { shot_index: 2, dropped: true, duration_s: 11 }
    ]
  },
  cut: {
    shots: [
      {
        timeline_id: "first",
        asset_id: "pin",
        versions: [{ asset_id: "pin", frames: 144, fps: 24 }]
      }
    ]
  },
  scriptVersions: null,
  planDetails: null
};
describe("local text enhancement", () => {
  it("retries malformed output on the same text model and keeps the original query", async () => {
    const run = vi
      .fn()
      .mockResolvedValueOnce("invalid")
      .mockResolvedValueOnce(
        '<think>plan</think>{"enhanced_prompt":"Red sky"}'
      );
    const getSnapshot = vi.fn();
    expect(
      await enhanceLocalPrompt({ query: " sunset " }, run, getSnapshot)
    ).toEqual({ enhanced_prompt: "Red sky" });
    expect(run).toHaveBeenCalledWith(
      expect.stringContaining("User prompt: sunset")
    );
    expect(run).toHaveBeenCalledTimes(2);
    expect(getSnapshot).not.toHaveBeenCalled();
  });
  it("uses pinned durations and only active scenes in cut order", async () => {
    expect(filmContext(snapshot)).toBe(
      "Film length: 0:10 (10 s).\nScenes, in order:\n1. 0:00, 6 s, INT. SHOP; people talk. They talk.\n2. 0:06, 4 s; no dialogue. A bell rings."
    );
    const run = vi
      .fn()
      .mockResolvedValue('{"enhanced_prompt":"`Quiet piano`"}');
    const result = await enhanceLocalPrompt(
      {
        version: "soundtrack",
        query: "",
        projectId: "film",
        durationSeconds: 70
      },
      run,
      async () => snapshot
    );
    expect(result.enhanced_prompt).toBe("Quiet piano");
    expect(run).toHaveBeenCalledWith(
      expect.stringContaining("## The film\nFilm length: 1:10 (70 s).")
    );
    expect(run).toHaveBeenCalledWith(
      expect.stringContaining("(none: choose the music yourself)")
    );
  });
  it("trims long music prompts at a sentence boundary", () => {
    const first = "a".repeat(1500) + ".";
    expect(trimSoundtrackPrompt(first + " " + "b".repeat(600))).toBe(first);
  });
  it("describes a crowd without counting individuals", () => {
    const { kind, prompt } = entityDescriptionPrompt(" CROWD ");
    expect(kind).toBe("crowd");
    expect(prompt).toContain("do not count");
  });
});
