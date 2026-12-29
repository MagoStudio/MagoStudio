import { SheetGroup, SheetGroupSchema } from "@schemas/scriptProject";
import { ShortCastMember, ShortChatCard } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { placeShortCastMembersInChat } from "./placeShortCastMembersInChat";

const AFTER_IDEA_DISPLAYED_MESSAGE_COUNT = 2;
const CHAT_END_DISPLAYED_MESSAGE_COUNT = 7;
const FIRST_CAST_AT = "2026-12-07T12:28:44+00:00";
const CHANGE_REQUEST_AT = "2026-12-07T15:27:50+00:00";
const CHANGE_REPLY_AT = "2026-12-07T15:27:51+00:00";
const REDRAW_STARTED_AT = "2026-12-07T15:28:23+00:00";
const LATER_QUESTION_AT = "2026-12-07T15:40:00+00:00";

const buildCastMember = (
  castMember: Pick<ShortCastMember, "token" | "url" | "status">
): ShortCastMember => ({
  name: castMember.token,
  kind: "character",
  prompt: null,
  ...castMember
});

const buildSheetGroup = (
  token: string,
  pictureCreatedAts: string[]
): SheetGroup =>
  SheetGroupSchema.parse({
    token,
    name: token,
    layer_id: `layer-${token}`,
    images: pictureCreatedAts.map((createdAt, pictureIndex) => ({
      asset_id: `${token}-${pictureIndex}`,
      clip_id: `clip-${token}-${pictureIndex}`,
      status: "succeeded",
      url: "https://assets.example/picture.jpg",
      thumbnail_url: "https://assets.example/picture_thumbnail.jpg",
      created_at: createdAt
    }))
  });

const buildChatMessages = (
  createdAts: string[],
  cardsByCreatedAt: Record<string, ShortChatCard[]> = {}
) =>
  createdAts.map((createdAt) => ({
    created_at: createdAt,
    cards: cardsByCreatedAt[createdAt] ?? []
  }));

const PEACH_CHANGE_CARD: ShortChatCard = {
  type: "asset",
  change: "edit_asset",
  token: "peach",
  before_asset_id: "peach-1"
};

const placeRedrawnPeach = ({
  url = "https://assets.example/mango.jpg",
  status = "ready",
  pictureCreatedAts = [REDRAW_STARTED_AT, FIRST_CAST_AT],
  cardsByCreatedAt
}: {
  url?: string | null;
  status?: ShortCastMember["status"];
  pictureCreatedAts?: string[];
  cardsByCreatedAt: Record<string, ShortChatCard[]>;
}) =>
  placeShortCastMembersInChat({
    shortCast: [
      buildCastMember({
        token: "strawberry",
        url: "https://assets.example/strawberry.jpg",
        status: "ready"
      }),
      buildCastMember({ token: "peach", url, status })
    ],
    sheetGroups: [
      buildSheetGroup("strawberry", [FIRST_CAST_AT]),
      buildSheetGroup("peach", pictureCreatedAts)
    ],
    chatMessages: buildChatMessages(
      [CHANGE_REQUEST_AT, CHANGE_REPLY_AT],
      cardsByCreatedAt
    ),
    afterIdeaDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
    displayedMessageCountAtChatEnd: CHAT_END_DISPLAYED_MESSAGE_COUNT,
    isShortRunInProgress: true
  })[1];

describe("placeShortCastMembersInChat", () => {
  it("places the first cast after the idea", () => {
    expect(
      placeShortCastMembersInChat({
        shortCast: [
          buildCastMember({
            token: "peach",
            url: "https://assets.example/peach.jpg",
            status: "ready"
          })
        ],
        sheetGroups: [buildSheetGroup("peach", [FIRST_CAST_AT])],
        chatMessages: buildChatMessages([CHANGE_REQUEST_AT, CHANGE_REPLY_AT]),
        afterIdeaDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
        displayedMessageCountAtChatEnd: CHAT_END_DISPLAYED_MESSAGE_COUNT,
        isShortRunInProgress: true
      })
    ).toEqual([
      expect.objectContaining({
        afterDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
        castMemberPictureState: "drawn"
      })
    ]);
  });

  it("moves a redrawn cast member after the change that redrew it, and leaves the rest after the idea", () => {
    const castMembersInChat = placeShortCastMembersInChat({
      shortCast: [
        buildCastMember({
          token: "strawberry",
          url: "https://assets.example/strawberry.jpg",
          status: "ready"
        }),
        buildCastMember({
          token: "peach",
          url: "https://assets.example/mango.jpg",
          status: "ready"
        })
      ],
      sheetGroups: [
        buildSheetGroup("strawberry", [FIRST_CAST_AT]),
        buildSheetGroup("peach", [REDRAW_STARTED_AT, FIRST_CAST_AT])
      ],
      chatMessages: buildChatMessages([
        CHANGE_REQUEST_AT,
        CHANGE_REPLY_AT,
        LATER_QUESTION_AT
      ]),
      afterIdeaDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
      displayedMessageCountAtChatEnd: CHAT_END_DISPLAYED_MESSAGE_COUNT,
      isShortRunInProgress: true
    });

    expect(
      castMembersInChat.map(({ castMember, afterDisplayedMessageCount }) => [
        castMember.token,
        afterDisplayedMessageCount
      ])
    ).toEqual([
      ["strawberry", AFTER_IDEA_DISPLAYED_MESSAGE_COUNT],
      ["peach", AFTER_IDEA_DISPLAYED_MESSAGE_COUNT + 2]
    ]);
  });

  it("reads the newest picture by its time, not by its place in the list", () => {
    const [peachInChat] = placeShortCastMembersInChat({
      shortCast: [
        buildCastMember({
          token: "peach",
          url: "https://assets.example/mango.jpg",
          status: "ready"
        })
      ],
      sheetGroups: [
        buildSheetGroup("peach", [FIRST_CAST_AT, REDRAW_STARTED_AT])
      ],
      chatMessages: buildChatMessages([CHANGE_REQUEST_AT, CHANGE_REPLY_AT]),
      afterIdeaDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
      displayedMessageCountAtChatEnd: CHAT_END_DISPLAYED_MESSAGE_COUNT,
      isShortRunInProgress: true
    });

    expect(peachInChat.afterDisplayedMessageCount).toBe(
      AFTER_IDEA_DISPLAYED_MESSAGE_COUNT + 2
    );
  });

  it("shows a redraw still in progress as a picture being drawn, even without a picture yet", () => {
    expect(
      placeShortCastMembersInChat({
        shortCast: [
          buildCastMember({ token: "peach", url: null, status: "rendering" })
        ],
        sheetGroups: [
          buildSheetGroup("peach", [REDRAW_STARTED_AT, FIRST_CAST_AT])
        ],
        chatMessages: buildChatMessages([CHANGE_REQUEST_AT, CHANGE_REPLY_AT]),
        afterIdeaDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
        displayedMessageCountAtChatEnd: CHAT_END_DISPLAYED_MESSAGE_COUNT,
        isShortRunInProgress: true
      })
    ).toEqual([
      expect.objectContaining({
        afterDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT + 2,
        castMemberPictureState: "beingDrawn"
      })
    ]);
  });

  it("shows a first-cast member whose picture is being drawn after the idea", () => {
    expect(
      placeShortCastMembersInChat({
        shortCast: [
          buildCastMember({ token: "peach", url: null, status: "rendering" })
        ],
        sheetGroups: [buildSheetGroup("peach", [FIRST_CAST_AT])],
        chatMessages: buildChatMessages([]),
        afterIdeaDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
        displayedMessageCountAtChatEnd: CHAT_END_DISPLAYED_MESSAGE_COUNT,
        isShortRunInProgress: true
      })
    ).toEqual([
      expect.objectContaining({
        afterDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
        castMemberPictureState: "beingDrawn"
      })
    ]);
  });

  it("shows a cast member as soon as the cast creates it, before its picture starts", () => {
    expect(
      placeShortCastMembersInChat({
        shortCast: [
          buildCastMember({ token: "peach", url: null, status: "waiting" })
        ],
        sheetGroups: [],
        chatMessages: buildChatMessages([]),
        afterIdeaDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
        displayedMessageCountAtChatEnd: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
        isShortRunInProgress: true
      })
    ).toEqual([
      expect.objectContaining({
        afterDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
        castMemberPictureState: "beingDrawn"
      })
    ]);
  });

  it("places a cast member with no picture yet after the last message shown in the chat", () => {
    expect(
      placeShortCastMembersInChat({
        shortCast: [
          buildCastMember({ token: "plum", url: null, status: "waiting" })
        ],
        sheetGroups: [],
        chatMessages: buildChatMessages([CHANGE_REQUEST_AT, CHANGE_REPLY_AT]),
        afterIdeaDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
        displayedMessageCountAtChatEnd: CHAT_END_DISPLAYED_MESSAGE_COUNT,
        isShortRunInProgress: true
      })
    ).toEqual([
      expect.objectContaining({
        afterDisplayedMessageCount: CHAT_END_DISPLAYED_MESSAGE_COUNT,
        castMemberPictureState: "beingDrawn"
      })
    ]);
  });

  it("places a cast member after the idea while its pictures are not loaded", () => {
    expect(
      placeShortCastMembersInChat({
        shortCast: [
          buildCastMember({
            token: "peach",
            url: "https://assets.example/mango.jpg",
            status: "ready"
          })
        ],
        sheetGroups: [],
        chatMessages: buildChatMessages([CHANGE_REQUEST_AT, CHANGE_REPLY_AT]),
        afterIdeaDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
        displayedMessageCountAtChatEnd: CHAT_END_DISPLAYED_MESSAGE_COUNT,
        isShortRunInProgress: true
      })
    ).toEqual([
      expect.objectContaining({
        afterDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT
      })
    ]);
  });

  it("keeps a redrawn cast member with the first cast when a change card already shows the redraw", () => {
    expect(
      placeRedrawnPeach({
        status: "rendering",
        cardsByCreatedAt: { [CHANGE_REPLY_AT]: [PEACH_CHANGE_CARD] }
      })
    ).toMatchObject({
      afterDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
      castMemberPictureState: "drawn"
    });
  });

  it("puts a cast member added by a change with the first cast, before and after its picture starts", () => {
    const cardsByCreatedAt = {
      [CHANGE_REPLY_AT]: [{ ...PEACH_CHANGE_CARD, before_asset_id: null }]
    };
    expect(
      placeRedrawnPeach({
        url: null,
        status: "waiting",
        pictureCreatedAts: [],
        cardsByCreatedAt
      }).afterDisplayedMessageCount
    ).toBe(AFTER_IDEA_DISPLAYED_MESSAGE_COUNT);
    expect(
      placeRedrawnPeach({
        url: null,
        status: "rendering",
        pictureCreatedAts: [REDRAW_STARTED_AT],
        cardsByCreatedAt
      }).afterDisplayedMessageCount
    ).toBe(AFTER_IDEA_DISPLAYED_MESSAGE_COUNT);
  });

  it("moves a cast member down when a later script change redraws it, or its card was only shown on request", () => {
    const movedDownCount = AFTER_IDEA_DISPLAYED_MESSAGE_COUNT + 2;
    expect(
      placeRedrawnPeach({
        cardsByCreatedAt: {
          [CHANGE_REQUEST_AT]: [PEACH_CHANGE_CARD],
          [CHANGE_REPLY_AT]: [{ type: "script", change: "edit_script" }]
        }
      }).afterDisplayedMessageCount
    ).toBe(movedDownCount);
    expect(
      placeRedrawnPeach({
        cardsByCreatedAt: {
          [CHANGE_REPLY_AT]: [{ ...PEACH_CHANGE_CARD, change: "show" }]
        }
      }).afterDisplayedMessageCount
    ).toBe(movedDownCount);
  });

  it("keeps the cast in the order its first pictures were made, not in the server's order", () => {
    const castMembersInChat = placeShortCastMembersInChat({
      shortCast: ["christmas_tree", "miya", "verdi", "waiting_room"].map(
        (token) =>
          buildCastMember({
            token,
            url:
              token === "waiting_room" ? null : "https://assets.example/a.jpg",
            status: token === "waiting_room" ? "waiting" : "ready"
          })
      ),
      sheetGroups: [
        buildSheetGroup("christmas_tree", ["2026-12-17T19:18:53+00:00"]),
        buildSheetGroup("miya", [
          "2026-12-17T19:50:40+00:00",
          "2026-12-17T19:18:40.7+00:00"
        ]),
        buildSheetGroup("verdi", ["2026-12-17T19:18:40.6+00:00"])
      ],
      chatMessages: [],
      afterIdeaDisplayedMessageCount: AFTER_IDEA_DISPLAYED_MESSAGE_COUNT,
      displayedMessageCountAtChatEnd: CHAT_END_DISPLAYED_MESSAGE_COUNT,
      isShortRunInProgress: true
    });

    expect(castMembersInChat.map(({ castMember }) => castMember.token)).toEqual(
      ["verdi", "miya", "christmas_tree", "waiting_room"]
    );
  });
});
