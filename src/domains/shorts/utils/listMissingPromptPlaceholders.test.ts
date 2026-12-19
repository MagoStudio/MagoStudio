import { describe, expect, it } from "vitest";

import { CHAT_PROMPT_PLACEHOLDERS } from "../constants";

import { listMissingPromptPlaceholders } from "./listMissingPromptPlaceholders";

describe("listMissingPromptPlaceholders", () => {
  it("returns nothing when every placeholder is kept", () => {
    expect(
      listMissingPromptPlaceholders({
        promptText: 'Rules: {story_rules}\nNow: {state} {"a": 1}',
        requiredPlaceholders: CHAT_PROMPT_PLACEHOLDERS
      })
    ).toEqual([]);
  });

  it("names each missing placeholder in order", () => {
    expect(
      listMissingPromptPlaceholders({
        promptText: "Talk like a pirate.",
        requiredPlaceholders: CHAT_PROMPT_PLACEHOLDERS
      })
    ).toEqual(["{story_rules}", "{state}"]);
  });

  it("needs nothing when no placeholder is required", () => {
    expect(
      listMissingPromptPlaceholders({
        promptText: "",
        requiredPlaceholders: []
      })
    ).toEqual([]);
  });
});
