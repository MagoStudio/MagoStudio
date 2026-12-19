import { describe, expect, it } from "vitest";

import { placeShortResultsInChat } from "./placeShortResultsInChat";

const AFTER_FIRST_IDEA = 2;

const chatMessagesInOrder = [
  { messageId: "message-1", isShownInChat: true },
  { messageId: "message-2", isShownInChat: false },
  { messageId: "message-3", isShownInChat: true },
  { messageId: "message-4", isShownInChat: true }
];

const placeResultsWithMessageIds = (messageIds: (string | null)[]) =>
  placeShortResultsInChat({
    shortResults: messageIds.map((messageId, resultIndex) => ({
      name: `result-${resultIndex}`,
      message_id: messageId
    })),
    chatMessagesInOrder,
    afterFirstIdeaDisplayedMessageCount: AFTER_FIRST_IDEA
  }).map(({ shortResult, afterDisplayedMessageCount }) => [
    shortResult.name,
    afterDisplayedMessageCount
  ]);

describe("placeShortResultsInChat", () => {
  it("places a result with no message id after the first idea", () => {
    expect(placeResultsWithMessageIds([null])).toEqual([
      ["result-0", AFTER_FIRST_IDEA]
    ]);
  });

  it("places a result after the shown chat message it belongs to", () => {
    expect(placeResultsWithMessageIds(["message-1", "message-4"])).toEqual([
      ["result-0", 3],
      ["result-1", 5]
    ]);
  });

  it("places a result of a hidden message after the latest shown message before it", () => {
    expect(placeResultsWithMessageIds(["message-2"])).toEqual([
      ["result-0", 3]
    ]);
  });

  it("places a result of a hidden message before any shown one after the first idea", () => {
    const placedResults = placeShortResultsInChat({
      shortResults: [{ message_id: "hidden-first" }],
      chatMessagesInOrder: [
        { messageId: "hidden-first", isShownInChat: false },
        { messageId: "message-1", isShownInChat: true }
      ],
      afterFirstIdeaDisplayedMessageCount: AFTER_FIRST_IDEA
    });

    expect(placedResults[0].afterDisplayedMessageCount).toBe(AFTER_FIRST_IDEA);
  });

  it("places a result of a message not loaded yet after the latest shown message", () => {
    expect(placeResultsWithMessageIds(["message-9"])).toEqual([
      ["result-0", 5]
    ]);
  });

  it("keeps the results in the backend's order", () => {
    expect(placeResultsWithMessageIds(["message-4", null])).toEqual([
      ["result-0", 5],
      ["result-1", AFTER_FIRST_IDEA]
    ]);
  });
});
