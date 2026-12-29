import { ShortChatMessage, ShortExport } from "@schemas/short";
import { describe, expect, it } from "vitest";

import { countShortChangesSentAfterFirstVideo } from "./countShortChangesSentAfterFirstVideo";

const TRY_AGAIN = "Try again";

const buildMessage = (
  id: string,
  role: ShortChatMessage["role"],
  content: string,
  options: string[] | null = null,
  createdAt: string | null = null
): ShortChatMessage => ({
  id,
  role,
  status: "COMPLETED",
  content,
  attachments: [],
  options,
  created_at: createdAt
});

const buildExport = (
  messageId: string | null,
  createdAt: string | null = null
): ShortExport => ({
  asset_id: `video-after-${messageId}`,
  plan_id: null,
  variant: null,
  url: "https://cdn.example/video.mp4",
  thumbnail_url: null,
  message_id: messageId,
  created_at: createdAt
});

const countChanges = (
  shortChatMessages: ShortChatMessage[],
  shortExports: ShortExport[]
) =>
  countShortChangesSentAfterFirstVideo({
    shortChatMessages,
    shortExports,
    tryAgainMessageText: TRY_AGAIN
  });

describe("countShortChangesSentAfterFirstVideo", () => {
  it("is 0 while the short has no video", () => {
    expect(
      countChanges([buildMessage("m1", "user", "Make it funnier")], [])
    ).toBe(0);
  });

  it("leaves out messages sent before the first video", () => {
    expect(
      countChanges(
        [
          buildMessage("m1", "user", "Make it funnier"),
          buildMessage("m2", "assistant", "Done"),
          buildMessage("m3", "user", "Change the ending"),
          buildMessage("m4", "assistant", "Done"),
          buildMessage("m5", "user", "Add rain")
        ],
        [buildExport("m4"), buildExport("m2")]
      )
    ).toBe(2);
  });

  it("counts every later message when the video came before any message", () => {
    expect(
      countChanges(
        [
          buildMessage("m1", "user", "Add rain"),
          buildMessage("m2", "assistant", "Done")
        ],
        [buildExport(null)]
      )
    ).toBe(1);
  });

  it("places messages by the video's time when the video has no message", () => {
    expect(
      countChanges(
        [
          buildMessage(
            "m1",
            "user",
            "Make the captain older",
            null,
            "2026-12-01T10:00:00Z"
          ),
          buildMessage("m2", "assistant", "Done", null, "2026-12-01T10:01:00Z"),
          buildMessage("m3", "user", "Add rain", null, "2026-12-01T10:20:00Z")
        ],
        [buildExport(null, "2026-12-01T10:10:00Z")]
      )
    ).toBe(1);
  });

  it("places messages by the video's time when its message is not loaded", () => {
    expect(
      countChanges(
        [
          buildMessage(
            "m1",
            "user",
            "Make it funnier",
            null,
            "2026-12-01T10:00:00Z"
          ),
          buildMessage("m2", "assistant", "Done", null, "2026-12-01T10:01:00Z"),
          buildMessage("m3", "user", "Add rain", null, "2026-12-01T10:20:00Z"),
          buildMessage("m4", "assistant", "Done", null, "2026-12-01T10:21:00Z"),
          buildMessage(
            "m5",
            "user",
            "Change the ending",
            null,
            "2026-12-01T10:30:00Z"
          )
        ],
        [buildExport("m-not-loaded", "2026-12-01T10:10:00Z")]
      )
    ).toBe(2);
  });

  it("leaves out answers to the Agent's question and Try again", () => {
    expect(
      countChanges(
        [
          buildMessage("m1", "user", "Change the cat"),
          buildMessage("m2", "assistant", "Which cat?", ["Grey", "Black"]),
          buildMessage("m3", "user", "Grey"),
          buildMessage("m4", "assistant", "That did not work"),
          buildMessage("m5", "user", TRY_AGAIN)
        ],
        [buildExport(null)]
      )
    ).toBe(1);
  });

  it("leaves out the hidden change size check", () => {
    expect(
      countChanges(
        [
          buildMessage("m1", "user", "Add rain"),
          buildMessage(
            "m2",
            "user",
            "The video's scenes:\n1. A street\nThe user's change request: Add rain"
          )
        ],
        [buildExport(null)]
      )
    ).toBe(1);
  });
});
