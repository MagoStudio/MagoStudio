import { ShortChatCard, ShortChatMessage } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { didLatestShortChangeAskForNewAssets } from "./didLatestShortChangeAskForNewAssets";

const assetChange: ShortChatCard = {
  type: "asset",
  change: "edit_asset",
  token: "rex",
  before_asset_id: "rex-v1"
};
const storyChange: ShortChatCard = { type: "story", change: "revise_story" };
const rexWithOldPicture = { token: "rex", asset_id: "rex-v1" };
const rexWithNewPicture = { token: "rex", asset_id: "rex-v2" };

describe("didLatestShortChangeAskForNewAssets", () => {
  it("is true when the latest change redraws a picture, even after a picture was only shown", () => {
    expect(
      didLatestShortChangeAskForNewAssets({
        chatMessages: [
          { role: "assistant", cards: [storyChange] },
          { role: "assistant", cards: [assetChange] },
          { role: "assistant", cards: [{ ...assetChange, change: "show" }] },
          { role: "assistant", cards: [] }
        ],
        castMembers: [rexWithOldPicture]
      })
    ).toBe(true);
  });

  it("is true for a change that was queued and now runs", () => {
    expect(
      didLatestShortChangeAskForNewAssets({
        chatMessages: [
          { role: "assistant", cards: [{ ...assetChange, queued: true }] }
        ],
        castMembers: [rexWithOldPicture]
      })
    ).toBe(true);
  });

  it("is false once the new picture is there", () => {
    expect(
      didLatestShortChangeAskForNewAssets({
        chatMessages: [{ role: "assistant", cards: [assetChange] }],
        castMembers: [rexWithNewPicture]
      })
    ).toBe(false);
  });

  it("is false when a newer change is about something else", () => {
    expect(
      didLatestShortChangeAskForNewAssets({
        chatMessages: [
          { role: "assistant", cards: [assetChange] },
          { role: "assistant", cards: [storyChange] }
        ],
        castMembers: [rexWithOldPicture]
      })
    ).toBe(false);
  });

  it("is false when nothing was changed yet", () => {
    expect(
      didLatestShortChangeAskForNewAssets({
        chatMessages: [{ role: "user" }, { role: "assistant", cards: [] }],
        castMembers: []
      })
    ).toBe(false);
  });

  it("is false when the user's latest message asked for something without new assets", () => {
    const userMessage: Pick<ShortChatMessage, "role" | "cards"> = {
      role: "user"
    };
    expect(
      didLatestShortChangeAskForNewAssets({
        chatMessages: [
          userMessage,
          { role: "assistant", cards: [assetChange] },
          userMessage,
          { role: "assistant", cards: [] }
        ],
        castMembers: [rexWithOldPicture]
      })
    ).toBe(false);
  });

  it("is true while the Agent's reply to the user's latest message redraws a picture", () => {
    expect(
      didLatestShortChangeAskForNewAssets({
        chatMessages: [
          { role: "user" },
          { role: "assistant", cards: [assetChange] }
        ],
        castMembers: [rexWithOldPicture]
      })
    ).toBe(true);
  });
});
