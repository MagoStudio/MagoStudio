import { describe, expect, it } from "vitest";

import { removeStopBeforeRenderingSentence } from "./removeStopBeforeRenderingSentence";

describe("removeStopBeforeRenderingSentence", () => {
  it("removes the sentence from the end and from the middle of a message", () => {
    expect(
      removeStopBeforeRenderingSentence(
        "Framing both cats farther back. I'll stop before rendering the scenes and wait for your go-ahead."
      )
    ).toBe("Framing both cats farther back.");
    expect(
      removeStopBeforeRenderingSentence(
        "Now making the changes. I'll stop before rendering the scenes and wait for your go-ahead. I skipped scene 2."
      )
    ).toBe("Now making the changes. I skipped scene 2.");
  });

  it("keeps a message without the sentence as it is", () => {
    const messageText = "First paragraph.\n\n- One\n- Two\n";
    expect(removeStopBeforeRenderingSentence(messageText)).toBe(messageText);
  });
});
