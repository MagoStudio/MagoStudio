import { describe, it, expect, vi } from "vitest";

import { localStoryPrompts } from "../../../shared/storyPrompts.generated";
import { materialiseCasting } from "../casting/materialiseCasting";

import fixture from "./backend.fixtures.json";
import { leanCast } from "./cast";
import { prompts } from "./contracts.generated";
import { ask, frame, keptPercent, overrides } from "./model";
import { fitPlan, fitScene, planText, renderScript } from "./screenplay";
import { summary, storySource, matchImages } from "./summary";
import { check, isScript, validateScript } from "./validate";
import { applyContinuity, writeScript } from "./writer";

const registry = { characters: [], environments: [], props: [], crowds: [] };
const response = (value: unknown) => async () => JSON.stringify(value);
const input = { source: "Show a warning", images: [], settings: {} };
describe("production Story contracts", () => {
  it.each(["native", "cropped"] as const)(
    "packs the backend %s staging into the video prompt",
    (mode) => {
      const result = materialiseCasting({
        casting: structuredClone(fixture.casting),
        previousState: null,
        renderSequences: true,
        engine: "minimax_h3_max",
        targetDurationS: 12,
        croppedStory: mode === "cropped"
      });
      expect(
        (result.state.shots as { video_prompt: string }[]).map(
          (s) => s.video_prompt
        )
      ).toEqual(fixture[mode]);
    }
  );
  it("treats prefilled prompt defaults as defaults and retains only actual overrides", () => {
    expect(
      overrides({
        ...localStoryPrompts,
        story: localStoryPrompts.story.replaceAll("\n", "\r\n"),
        casting: "custom cast"
      })
    ).toEqual({ casting: "custom cast" });
  });
  it("uses explicit replacements even when a similar name appears first", async () => {
    const image = {
      asset_id: "replacement",
      subject: "ann",
      token: "ann",
      job: "draw_from",
      by_user: true
    };
    const matches = await matchImages(
      async () => {
        throw Error("unexpected model call");
      },
      [image],
      [
        { name: "Ann", token: "other" },
        { name: "Annie", token: "ann" }
      ]
    );
    expect(matches.get(image)?.token).toBe("ann");
  });
  it("renders the backend screenplay and cast from the same structured responses", async () => {
    const plan = fitPlan(await ask(response(fixture.plan), "outline"), 12);
    expect(planText(plan)).toBe(fixture.planText);
    const scene = fitScene(
      plan.scenes[0],
      await ask(response(fixture.scene), "scene")
    );
    const script = renderScript(plan, [scene]);
    expect(script).toBe(fixture.script);
    expect(leanCast(script, plan, {})).toEqual(fixture.casting);
  });
  it("omits vertical crop advice from uncropped writing and repair prompts", () => {
    const settings = { render_aspect: "16:9", crop_aspect: null };
    for (const prompt of [
      prompts.outline,
      prompts.scene_writer,
      prompts.continuity,
      localStoryPrompts.story
    ]) {
      const result = frame(prompt, settings);
      expect(result).toContain("16:9");
      expect(result).not.toMatch(/vertical|9:16|\{\{/);
    }
    const wide = fixture.checks.find((c) =>
      c.errors.some((e) => e.includes("vertical crop"))
    )!;
    expect(validateScript(wide.script, 12, false)).toEqual(
      wide.errors.filter((e) => !e.includes("vertical crop"))
    );
  });
  it.each(fixture.checks)(
    "matches the pinned mechanical checks %#",
    ({ script, errors }) => expect(validateScript(script, 12)).toEqual(errors)
  );
  it("checks source fidelity and asks only the faulty Scene for a repair", async () => {
    const source = 'EXT. Pier — NIGHT\nANN: "Look out!"\nANNIE: "Where?"';
    expect(isScript(source.split("\n").slice(1).join("\n"))).toBe(true);
    expect(isScript("An idea.")).toBe(false);
    const essentials = {
      exchanges: [
        {
          why: "warning",
          lines: [{ speaker: "Ann", line: "Look out!", core: true }]
        }
      ],
      events: []
    };
    const run = vi.fn(async (p: string) => {
      if (p.startsWith(prompts.essentials)) return JSON.stringify(essentials);
      if (p.startsWith(prompts.outline)) return JSON.stringify(fixture.plan);
      if (p.includes("THIS SCENE:"))
        return JSON.stringify(
          p.includes("YOUR PREVIOUS SHOTS:")
            ? fixture.scene
            : { ...fixture.scene, shots: fixture.scene.shots.slice(2) }
        );
      return JSON.stringify(registry);
    });
    const result = await writeScript(run, { ...input, source });
    expect(result.script).toBe(fixture.script);
    expect(result.casting).toEqual(fixture.casting);
    expect(
      run.mock.calls.some(([p]) => p.includes('CORE - Ann: "Look out!"'))
    ).toBe(true);
    expect(
      run.mock.calls.filter(([p]) => p.includes("YOUR PREVIOUS SHOTS:"))
    ).toHaveLength(1);
    expect(
      check(
        result.script.replace("Look out!", "Stop."),
        12,
        result.arc,
        source,
        essentials
      ).join(" ")
    ).toContain("is missing");
  });
  it("falls back to the single writer after schema retry and reports residual warnings", async () => {
    const run = vi.fn(async (p: string) => {
      if (p.startsWith(prompts.outline)) return "not JSON";
      if (p.includes("SCRIPT:\n") && p.includes("continuity supervisor"))
        return JSON.stringify({ states: [], problems: [], fixes: [] });
      return JSON.stringify({
        ...fixture.plan,
        target_duration_s: 95,
        script: fixture.script
      });
    });
    const result = await writeScript(run, input);
    expect(result.target).toBe(78);
    expect(result.warnings[0]).toContain("cut to that length");
    expect(result.warnings.join(" ")).toContain("shots add up");
    expect(
      run.mock.calls.filter(([p]) => p.startsWith(prompts.outline))
    ).toHaveLength(2);
    expect(
      run.mock.calls.filter(([p]) => p.includes("YOUR PREVIOUS SCRIPT:"))
    ).toHaveLength(2);
  });
  it("repairs blocking plan errors before writing any shots and uses the registry image prompts", async () => {
    const run = vi.fn(async (p: string) => {
      if (p.startsWith(prompts.outline))
        return JSON.stringify(
          p.includes("YOUR PREVIOUS PLAN:")
            ? fixture.plan
            : { ...fixture.plan, environments: [] }
        );
      if (p.includes("THIS SCENE:")) return JSON.stringify(fixture.scene);
      return JSON.stringify({
        ...registry,
        characters: [{ name: "Ann", index: 0, t2i_prompt: "Single sailor" }]
      });
    });
    const result = await writeScript(run, input);
    expect(run.mock.calls[1][0]).toContain("is not in the environments list");
    expect(result.casting?.characters).toEqual([
      expect.objectContaining({ t2i_prompt: "Single sailor" }),
      expect.objectContaining({ t2i_prompt: "Child" })
    ]);
  });
  it("honours custom writers, preserves timecodes and dialogue in continuity fixes", async () => {
    const run = vi.fn(async (p: string) =>
      JSON.stringify(
        p.startsWith("custom")
          ? { ...fixture.plan, script: fixture.script }
          : { states: [], problems: [], fixes: [] }
      )
    );
    const result = await writeScript(run, {
      ...input,
      writer: "custom {{SCRIPT_COMPOSITION}}"
    });
    expect(run.mock.calls[0][0]).toContain(
      "custom Composition for a vertical frame"
    );
    expect(result.casting).toBeUndefined();
    expect(
      applyContinuity(result.script, [
        { scene: 1, shot: 1, text: "[Shot 1] (0-7s) Oops." }
      ])
    ).toBe(result.script);
    expect(keptPercent({ render_aspect: "16:9", crop_aspect: "9:16" })).toBe(
      32
    );
    expect(
      frame(prompts.scene_writer, {
        render_aspect: "16:9",
        crop_aspect: "9:16"
      })
    ).toContain("32%");
  });
  it("retries malformed JSON, skips unknown ids and preserves explicit image roles", async () => {
    const images = [
      { asset_id: "1", by_user: true, job: "style" },
      { asset_id: "2" }
    ];
    const run = vi
      .fn(
        response({
          title: "Pier",
          genre: "Drama",
          logline: "A warning",
          length_s: 12,
          user_set_length: true,
          characters: [],
          places: [],
          beats: [" ", " A ", "B", "C", "D", "E", "F", "G"],
          images: [{ asset_id: "1", job: "draw_from", subject: "Ann" }]
        })
      )
      .mockResolvedValueOnce("bad");
    const s = await summary(run, "idea", images);
    expect(run).toHaveBeenCalledTimes(2);
    expect(s.beats).toEqual(["A", "B", "C", "D", "E", "F"]);
    expect(images.map((i) => i.job)).toEqual(["style", "idea_only"]);
    expect(storySource("idea", images, s)).toContain(
      "12 seconds (asked for by the user)"
    );
    const uploads = [
      { asset_id: "a", job: "draw_from", subject: "ANN, sailor" },
      { asset_id: "b", job: "use_as_is", subject: "unknown" }
    ];
    const matches = await matchImages(
      response({
        matches: [
          { asset_id: "b", token: "ann", use_as_is: false },
          { asset_id: "b", token: "bad", use_as_is: false }
        ]
      }),
      uploads,
      [
        { name: "Ann", token: "ann" },
        { name: "No", token: "other" }
      ]
    );
    expect([...matches.keys()]).toEqual([uploads[0]]);
  });
});
