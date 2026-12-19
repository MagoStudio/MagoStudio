import { describe, expect, it } from "vitest";

import { isShortChangeSizeCheckChatMessage } from "./isShortChangeSizeCheckChatMessage";

describe("isShortChangeSizeCheckChatMessage", () => {
  it("finds the check request", () => {
    expect(
      isShortChangeSizeCheckChatMessage(
        "The video's scenes:\n- Scene 1: Dock\n\nThe user's change request:\nMake it 30 seconds"
      )
    ).toBe(true);
  });

  it("finds the check reply", () => {
    expect(
      isShortChangeSizeCheckChatMessage(
        '{"function_call": {"name": "judge_change_size", "args": {"size": "too_big"}}}'
      )
    ).toBe(true);
  });

  it("keeps a message the user typed", () => {
    expect(
      isShortChangeSizeCheckChatMessage("Make the captain wear a red coat")
    ).toBe(false);
  });

  it("keeps a reply from the video agent", () => {
    expect(
      isShortChangeSizeCheckChatMessage("I changed scene 2. Rendering it now.")
    ).toBe(false);
  });
});
