import type { ShortChatMessage, ShortChatMessageStatus } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { hasShortChatReplySettled } from "./hasShortChatReplySettled";
import {
  resolveShortChatPollIntervalMs,
  SHORT_CHAT_POLL_INTERVAL_MS
} from "./resolveShortChatPollIntervalMs";

const userMessage: ShortChatMessage = {
  id: "m1",
  role: "user",
  status: "COMPLETED",
  content: "Make the keeper older",
  attachments: [],
  created_at: null
};

const assistantReply = (status: ShortChatMessageStatus): ShortChatMessage => ({
  id: "m2",
  role: "assistant",
  status,
  content: status === "PENDING" ? null : "Done, re-rendering the cast.",
  attachments: [],
  created_at: null
});

describe("resolveShortChatPollIntervalMs", () => {
  it("polls while the last message is still being answered", () => {
    expect(
      resolveShortChatPollIntervalMs({
        messages: [userMessage, assistantReply("PENDING")],
        isShortPipelineRunning: false
      })
    ).toBe(SHORT_CHAT_POLL_INTERVAL_MS);
  });

  it.each(["COMPLETED", "FAILED"] as const)(
    "stops polling once the reply is %s",
    (status) => {
      expect(
        resolveShortChatPollIntervalMs({
          messages: [userMessage, assistantReply(status)],
          isShortPipelineRunning: false
        })
      ).toBe(false);
    }
  );

  it("keeps polling a settled chat while the short is running, so queued changes show up", () => {
    expect(
      resolveShortChatPollIntervalMs({
        messages: [userMessage, assistantReply("COMPLETED")],
        isShortPipelineRunning: true
      })
    ).toBe(SHORT_CHAT_POLL_INTERVAL_MS);
  });

  it("does not poll an empty chat", () => {
    expect(
      resolveShortChatPollIntervalMs({
        messages: [],
        isShortPipelineRunning: false
      })
    ).toBe(false);
  });
});

describe("hasShortChatReplySettled", () => {
  it("is true when a pending reply completes", () => {
    expect(
      hasShortChatReplySettled(
        [userMessage, assistantReply("PENDING")],
        [userMessage, assistantReply("COMPLETED")]
      )
    ).toBe(true);
  });

  it("is false while the reply is still pending", () => {
    expect(
      hasShortChatReplySettled(
        [userMessage, assistantReply("PENDING")],
        [userMessage, assistantReply("PENDING")]
      )
    ).toBe(false);
  });

  it("is false on the first load, when there was nothing pending before", () => {
    expect(
      hasShortChatReplySettled(undefined, [
        userMessage,
        assistantReply("COMPLETED")
      ])
    ).toBe(false);
  });
});
