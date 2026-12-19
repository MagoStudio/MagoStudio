import { describe, expect, it, vi } from "vitest";

import { LocalScriptProjectService } from "./localScriptProjectService";
import { planShotRun } from "./shots/planShotRun";
import { chat } from "./stories/chat";
import {
  applyStoryEdits,
  StoryChanges,
  storyEditContext,
  storyChangeCards
} from "./storyEdits";

const fixture = () => {
  const shots = ["a", "b", "c"].map((timeline_id, shot_index) => ({
    timeline_id,
    shot_index,
    duration_s: 6,
    tags: { characters: ["fox"] },
    video_prompt: "A fox walks."
  }));
  const state = {
    shots,
    keys: [
      {
        kind: "character",
        name: "Fox",
        token: "fox",
        effective_asset_id: "orange",
        images: [
          { asset_id: "red", url: "red.png" },
          { asset_id: "orange", url: "orange.png" }
        ]
      }
    ]
  };
  const cut = {
    shots: shots.map(({ timeline_id }) => ({
      timeline_id,
      asset_id: "latest",
      versions: [
        { asset_id: "early", ready: true, url: "early.mp4" },
        { asset_id: "failed", ready: false },
        { asset_id: "latest", ready: true, url: "latest.mp4" }
      ]
    })),
    export: { stale: false }
  };
  const put = vi.fn();
  const commit = vi.fn();
  const runCloudText = vi.fn();
  const service = new LocalScriptProjectService(
    {
      get: async () => ({
        type: "script_to_shots",
        origin: "local",
        settings: {}
      })
    } as never,
    {
      get: async () => structuredClone({ state, cut }),
      put,
      commitStoryEdit: commit
    } as never,
    async () => {
      throw Error("unexpected local model call");
    },
    undefined,
    undefined,
    runCloudText
  );
  const edit = (actions: unknown[]) =>
    service.commitStoryEdit(
      "story",
      StoryChanges.parse({ reply: "OK", actions }).actions,
      ["a", "b", "c"],
      (result) => ({ result })
    );
  return { edit, put, commit, service, runCloudText, state, cut };
};
describe("Story edit batches", () => {
  it("selects the ready matching take when an earlier reference is restored", async () => {
    const { state, cut, service, put } = fixture();
    Object.assign(state.shots[0], {
      references: { characters: [{ asset_id: "red" }] }
    });
    const input = { projectId: "story", timelineIds: ["a"], isDryRun: false };
    const run = planShotRun({
      shots: state.shots,
      cutShots: [],
      request: input,
      inFlight: new Map()
    });
    Object.assign(cut.shots[0].versions[0], {
      fingerprint: run.planned[0].renderSpec.fingerprint
    });
    await service.generateShots(input);
    await service.generateStoryShots({ ...input, isDryRun: true });
    expect(put).not.toHaveBeenCalled();
    await expect(service.generateStoryShots(input)).resolves.toMatchObject({
      plan_id: null
    });
    expect(put.mock.calls[0][0].cut.shots[0]).toMatchObject({
      pinned_asset_id: "early",
      asset_id: "early",
      url: "early.mp4"
    });
    expect(put.mock.calls[0][0].cut.export.stale).toBe(true);
  });
  it("does not start a partial Story job when another Scene lacks references", async () => {
    const { state, service, put } = fixture();
    Object.assign(state.shots[0], {
      references: { characters: [{ asset_id: "red" }] }
    });
    await expect(
      service.generateStoryShots({ projectId: "story", isDryRun: false })
    ).resolves.toMatchObject({
      plan_id: null,
      would_run_timeline_ids: ["a"],
      blocked: [{ timeline_id: "b" }, { timeline_id: "c" }]
    });
    expect(put).not.toHaveBeenCalled();
  });
  it("rejects the entire batch if tagging cast members exceeds the Scene limit", async () => {
    const { edit, commit } = fixture();
    const actions = Array.from({ length: 12 }, (_, i) => {
      const token = "bird" + i;
      return [
        {
          type: "add_asset",
          kind: "character",
          name: token,
          token,
          image_prompt: "A wren"
        },
        { type: "tag_asset", scene: 1, token }
      ];
    }).flat();
    await expect(edit(actions)).rejects.toThrow("at most 12 characters");
    expect(commit).not.toHaveBeenCalled();
  });
  it("omits unfilmed Scene and unfinished cast cards and deduplicates visible changes", () => {
    const { state, cut } = fixture();
    const actions = StoryChanges.parse({
      reply: "OK",
      actions: [
        { type: "edit_scene", scene: 1, video_prompt: "A fox stops." },
        { type: "add_scene", video_prompt: "A fox sleeps." },
        { type: "edit_scene", scene: 2, heading: "A new title" },
        { type: "edit_asset", token: "fox", image_prompt: "A red fox." },
        {
          type: "edit_asset",
          token: "fox",
          image_prompt: "A red fox in the snow."
        }
      ]
    }).actions;
    const asset = {
      type: "asset",
      change: "edit_asset",
      token: "fox",
      before_asset_id: "orange"
    };
    expect(storyChangeCards(state, { shots: [] }, actions, [])).toEqual([
      asset
    ]);
    expect(
      storyChangeCards(state, cut, actions, [], {
        images: ["fox"],
        restoredImages: [],
        editedScenes: ["a", "b", "added"],
        restoredScenes: []
      })
    ).toEqual([
      asset,
      {
        type: "scene",
        change: "edit_scene",
        timeline_id: "a",
        before_asset_id: "latest"
      },
      {
        type: "scene",
        change: "add_scene",
        timeline_id: "added",
        before_asset_id: null
      }
    ]);
    Object.assign(state.keys[0], { effective_asset_id: null });
    expect(storyChangeCards(state, { shots: [] }, actions, [])).toEqual([]);
  });
  it("translates production calls for uploads, hidden Scenes, tagging and reroll", async () => {
    const { state, cut } = fixture();
    Object.assign(state.shots[1], { hidden: true });
    const calls = [
      {
        name: "assign_upload",
        args: {
          asset_id: "bird",
          name: "Bird",
          prompt: "A wren",
          kind: "character",
          scenes: [1],
          summary: "Adding Bird."
        }
      },
      {
        name: "edit_scene",
        args: {
          hidden_scene: 1,
          hidden: false,
          summary: "Bringing the Scene back."
        }
      },
      {
        name: "reroll_scene",
        args: { scene: 2, summary: "Taking another shot." }
      }
    ];
    const change = await chat(
      async () => JSON.stringify({ calls }),
      "edit",
      "cast",
      storyEditContext(state, cut)
    );
    expect(change.uploads[0]).toMatchObject({
      asset_id: "bird",
      job: "use_as_is",
      subject: "bird"
    });
    const result = applyStoryEdits(state, cut, 1, change.actions);
    expect(result.reroll).toEqual(["c"]);
    expect(state.shots[0].tags.characters).toEqual(["fox", "bird"]);
    expect(storyEditContext(state, cut).scenes).toHaveLength(3);
  });
  it("binds Scene numbers before moving, removing and adding Scenes and resolves the new cast", async () => {
    const { edit, commit } = fixture();
    await edit([
      { type: "move_scene", scene: 3, position: 1 },
      { type: "remove_scene", scene: 2 },
      {
        type: "edit_scene",
        scene: 1,
        video_prompt: "Fox dances.",
        tags: { characters: ["fox", "bird"] }
      },
      {
        type: "add_scene",
        position: 2,
        heading: "Dawn",
        video_prompt: "Bird sings.",
        tags: { characters: ["bird"] }
      },
      {
        type: "add_asset",
        kind: "character",
        name: "Bird",
        token: "bird",
        image_prompt: "A wren"
      },
      { type: "change_style", style: "Watercolor" }
    ]);
    expect(commit).toHaveBeenCalledOnce();
    const [, state, cut, story, style] = commit.mock.calls[0];
    expect(
      state.shots
        .filter((s: { hidden?: boolean }) => !s.hidden)
        .map((s: { timeline_id: string }) => s.timeline_id)
    ).toEqual(["c", expect.any(String), "a"]);
    expect(state.shots[1]).toMatchObject({
      heading: "Dawn",
      manual: true,
      missing_references: [{ token: "bird", reason: "no image" }]
    });
    expect(state.shots[2]).toMatchObject({
      timeline_id: "a",
      video_prompt: "Fox dances."
    });
    expect(cut.shots).toHaveLength(4);
    expect(cut.shots[1].versions).toHaveLength(3);
    expect(cut.export.stale).toBe(true);
    expect(story.result.images).toEqual(
      expect.arrayContaining(["fox", "bird"])
    );
    expect(style).toBe("Watercolor");
  });
  it("pins finished takes and image versions, retaining all other versions", async () => {
    const { edit, commit, state, cut } = fixture();
    expect(storyEditContext(state, cut).scenes[0].takes).toMatchObject([
      { take: 1, current: false },
      { take: 2, current: true }
    ]);
    await edit([
      { type: "restore_scene_take", scene: 2, take: 1 },
      { type: "edit_scene", scene: 2, heading: "New title" },
      { type: "restore_asset_version", token: "fox", version: 1 }
    ]);
    const [, edited, film, story] = commit.mock.calls[0];
    expect(edited.keys[0].effective_asset_id).toBe("red");
    expect(edited.shots[0].references.characters[0].asset_id).toBe("red");
    expect(film.shots[1]).toMatchObject({
      asset_id: "early",
      pinned_asset_id: "early",
      url: "early.mp4"
    });
    expect(film.shots[1].versions).toHaveLength(3);
    expect(story.result.restoredScenes).toEqual(["b"]);
  });
  it("returns structured feedback for a locked Scene", async () => {
    const { state, edit } = fixture();
    Object.assign(state.shots[0], { locked: true });
    await expect(
      edit([{ type: "edit_scene", scene: 1, heading: "Opening" }])
    ).rejects.toMatchObject({
      feedback: { code: "locked", scene: 1 }
    });
  });
  it("discards the entire turn on an invalid reference", async () => {
    const { edit, commit } = fixture();
    await expect(
      edit([
        { type: "remove_scene", scene: 2 },
        { type: "edit_scene", scene: 3, tags: { characters: ["unknown"] } }
      ])
    ).rejects.toThrow("unknown");
    expect(commit).not.toHaveBeenCalled();
  });
  it("uses the project text bridge for structured replies, with no silent local retry on a cloud failure", async () => {
    const { service, runCloudText } = fixture();
    runCloudText
      .mockResolvedValueOnce({ content: '{"script":"Film"}' })
      .mockRejectedValueOnce(Error("cloud failure"));
    expect(await service.completeStructuredText("story", "Write")).toBe(
      '{"script":"Film"}'
    );
    expect(runCloudText).toHaveBeenCalledWith(
      "story",
      expect.objectContaining({ message: "Write" }),
      { localProjectId: "story" }
    );
    await expect(
      service.completeStructuredText("story", "Write")
    ).rejects.toThrow("cloud failure");
  });
});
