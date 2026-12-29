import { SheetGroup } from "@schemas/scriptProject";
import { Short, ShortChatCard } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { resolveShortChatCardView } from "./resolveShortChatCardView";

const castMember = (overrides = {}) => ({
  token: "rex",
  name: "Rex",
  kind: "character" as const,
  prompt: null,
  url: "https://cdn/rex-current.png",
  asset_id: "new",
  kept_as_uploaded: false,
  status: "ready" as const,
  ...overrides
});
const shortWith = (
  cast = [castMember()],
  scenes: unknown[] = [],
  pipelineStatus = "running"
) =>
  ({ cast, scenes, pipeline: { status: pipelineStatus } }) as unknown as Short;
const version = (assetId: string, status = "success") => ({
  asset_id: assetId,
  status,
  url: `https://cdn/rex-${assetId}.png`,
  thumbnail_url: `https://cdn/rex-${assetId}-t.png`
});
const groupsWith = (...versionsNewestFirst: unknown[]) =>
  [{ token: "rex", images: versionsNewestFirst }] as unknown as SheetGroup[];
const edit: ShortChatCard = {
  type: "asset",
  change: "edit_asset",
  token: "rex",
  before_asset_id: "old"
};

describe("resolveShortChatCardView", () => {
  it("pairs a local redraw with its original picture, even after another redraw", () => {
    const short = shortWith([castMember({ asset_id: "latest" })]);
    short.engine_id = "minimax_h3_local";
    const sheetGroups = groupsWith(
      version("old", "available"),
      version("new", "available"),
      version("latest", "available")
    );
    expect(
      resolveShortChatCardView({ card: edit, short, sheetGroups })
    ).toMatchObject({
      beforeImageUrl: "https://cdn/rex-old-t.png",
      afterImageUrl: "https://cdn/rex-new-t.png",
      changeState: "updated"
    });
    expect(sheetGroups[0].images[0].asset_id).toBe("old");
  });
  it("shows the old picture and the one this change drew", () => {
    expect(
      resolveShortChatCardView({
        card: edit,
        short: shortWith(),
        sheetGroups: groupsWith(version("new"), version("old"))
      })
    ).toEqual({
      kind: "asset",
      name: "Rex",
      beforeImageUrl: "https://cdn/rex-old-t.png",
      afterImageUrl: "https://cdn/rex-new-t.png",
      beforeFullSizeImageUrl: "https://cdn/rex-old.png",
      afterFullSizeImageUrl: "https://cdn/rex-new.png",
      changeState: "updated",
      isKeptAsUploaded: false
    });
  });

  it("is drawing until the version made by this change exists and has succeeded", () => {
    const short = shortWith([castMember({ asset_id: "old" })]);
    expect(
      resolveShortChatCardView({
        card: edit,
        short,
        sheetGroups: groupsWith(version("old"))
      })
    ).toMatchObject({ changeState: "drawing", afterImageUrl: null });
    expect(
      resolveShortChatCardView({
        card: edit,
        short,
        sheetGroups: groupsWith(version("new", "pending"), version("old"))
      })
    ).toMatchObject({ changeState: "drawing" });
  });

  it("keeps showing its own result after a later change to the same picture", () => {
    expect(
      resolveShortChatCardView({
        card: edit,
        short: shortWith([castMember({ asset_id: "newest" })]),
        sheetGroups: groupsWith(
          version("newest"),
          version("new"),
          version("old")
        )
      })
    ).toMatchObject({
      changeState: "updated",
      afterImageUrl: "https://cdn/rex-new-t.png"
    });
  });

  it("fails only when the drawing or the run reports a failure", () => {
    const cardViewAfterRun = (overrides: {
      castAssetId?: string;
      castStatus?: string;
      pipelineStatus?: string;
      isRunOfThisChangeStarting?: boolean;
    }) =>
      resolveShortChatCardView({
        card: edit,
        short: shortWith(
          [
            castMember({
              asset_id: overrides.castAssetId ?? "old",
              status: overrides.castStatus ?? "ready"
            })
          ],
          [],
          overrides.pipelineStatus ?? "done"
        ),
        sheetGroups: groupsWith(version("old")),
        isRunOfThisChangeStarting: overrides.isRunOfThisChangeStarting
      });

    expect(cardViewAfterRun({ pipelineStatus: "failed" })).toMatchObject({
      changeState: "failed"
    });
    expect(cardViewAfterRun({ castStatus: "failed" })).toMatchObject({
      changeState: "failed"
    });
    expect(cardViewAfterRun({ isRunOfThisChangeStarting: true })).toMatchObject(
      { changeState: "drawing" }
    );
    expect(cardViewAfterRun({ pipelineStatus: "running" })).toMatchObject({
      changeState: "drawing"
    });
    expect(cardViewAfterRun({ castAssetId: "new" })).toMatchObject({
      changeState: "drawing"
    });
  });

  it("waits for a run, without failing, while no run is going and nothing failed", () => {
    const cardViewWithPipeline = (pipelineStatus: string) =>
      resolveShortChatCardView({
        card: edit,
        short: shortWith([castMember({ asset_id: "old" })], [], pipelineStatus),
        sheetGroups: groupsWith(version("old"))
      });

    expect(cardViewWithPipeline("awaiting_go_ahead")).toMatchObject({
      changeState: "waitingForRun",
      afterImageUrl: null
    });
    expect(cardViewWithPipeline("awaiting_approval")).toMatchObject({
      changeState: "waitingForRun"
    });
    expect(cardViewWithPipeline("done")).toMatchObject({
      changeState: "waitingForRun"
    });
    expect(cardViewWithPipeline("paused")).toMatchObject({
      changeState: "waitingForRun"
    });
  });

  it("says when its drawing failed, and when the change waits for the current run", () => {
    const short = shortWith([castMember({ asset_id: "old" })]);
    expect(
      resolveShortChatCardView({
        card: edit,
        short,
        sheetGroups: groupsWith(version("new", "failed"), version("old"))
      })
    ).toMatchObject({ changeState: "failed" });
    expect(
      resolveShortChatCardView({
        card: { ...edit, queued: true },
        short,
        sheetGroups: groupsWith(version("old"))
      })
    ).toMatchObject({ changeState: "queued" });
  });

  it("shows the restored version for a restore, and the first drawing for a new member", () => {
    expect(
      resolveShortChatCardView({
        card: {
          ...edit,
          change: "restore_asset_version",
          before_asset_id: "new"
        },
        short: shortWith([castMember({ asset_id: "old" })]),
        sheetGroups: groupsWith(version("new"), version("old"))
      })
    ).toMatchObject({
      changeState: "updated",
      afterImageUrl: "https://cdn/rex-old-t.png"
    });
    expect(
      resolveShortChatCardView({
        card: { ...edit, change: "add_asset", before_asset_id: null },
        short: shortWith(),
        sheetGroups: groupsWith(version("first"))
      })
    ).toMatchObject({
      changeState: "updated",
      beforeImageUrl: null,
      afterImageUrl: "https://cdn/rex-first-t.png"
    });
  });

  it("shows only the current picture for something the chat was asked to show", () => {
    expect(
      resolveShortChatCardView({
        card: { type: "asset", change: "show", token: "rex" },
        short: shortWith([castMember({ kept_as_uploaded: true })]),
        sheetGroups: groupsWith(version("new"))
      })
    ).toMatchObject({
      changeState: "shown",
      beforeImageUrl: null,
      afterImageUrl: "https://cdn/rex-current.png",
      isKeptAsUploaded: true
    });
  });

  it("has no card for a scene, and drops a card whose subject is gone", () => {
    const scene = {
      timeline_id: "t1",
      number: 2,
      poster_url: "https://cdn/p.jpg",
      asset_id: "take2",
      status: "ready"
    };
    const card: ShortChatCard = {
      type: "scene",
      change: "reroll_scene",
      timeline_id: "t1",
      before_asset_id: "take1"
    };
    expect(
      resolveShortChatCardView({
        card,
        short: shortWith([], [scene]),
        sheetGroups: []
      })
    ).toBeNull();
    expect(
      resolveShortChatCardView({
        card: edit,
        short: shortWith([]),
        sheetGroups: []
      })
    ).toBeNull();
    expect(
      resolveShortChatCardView({
        card: { type: "story", change: "revise_story" },
        short: undefined,
        sheetGroups: []
      })
    ).toEqual({ kind: "story" });
  });
});

describe("resolveShortChatCardView before the picture versions are loaded", () => {
  const card: ShortChatCard = {
    type: "asset",
    change: "edit_asset",
    token: "rex",
    before_asset_id: "old"
  };
  const cast = (overrides: object) =>
    ({
      cast: [
        {
          token: "rex",
          name: "Rex",
          kind: "character",
          prompt: null,
          url: "https://cdn/rex-current.png",
          asset_id: "new",
          status: "ready",
          ...overrides
        }
      ],
      scenes: []
    }) as unknown as Short;

  it("reads the change from the cast member instead of showing Drawing…", () => {
    expect(
      resolveShortChatCardView({ card, short: cast({}), sheetGroups: [] })
    ).toMatchObject({
      changeState: "updated",
      afterImageUrl: "https://cdn/rex-current.png"
    });
    expect(
      resolveShortChatCardView({
        card,
        short: cast({ asset_id: "old" }),
        sheetGroups: []
      })
    ).toMatchObject({ changeState: "shown" });
    expect(
      resolveShortChatCardView({
        card,
        short: cast({ asset_id: "old", status: "rendering" }),
        sheetGroups: []
      })
    ).toMatchObject({ changeState: "drawing" });
  });
});
