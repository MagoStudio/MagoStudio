import { describe, expect, it } from "vitest";

import { listChangedShortPrompts } from "./listChangedShortPrompts";

const shortPromptDefaults = {
  chat: "CHAT {story_rules} {state}",
  story: "STORY",
  casting: "CASTING"
};

describe("listChangedShortPrompts", () => {
  it("returns nothing when no prompt was edited", () => {
    expect(
      listChangedShortPrompts({ editedShortPrompts: {}, shortPromptDefaults })
    ).toEqual({});
  });

  it("drops a prompt edited back to its default", () => {
    expect(
      listChangedShortPrompts({
        editedShortPrompts: { story: "STORY", casting: "CAST MY WAY" },
        shortPromptDefaults
      })
    ).toEqual({ casting: "CAST MY WAY" });
  });

  it("treats surrounding spaces and Windows line endings as no change, as the backend does", () => {
    expect(
      listChangedShortPrompts({
        editedShortPrompts: {
          chat: "  CHAT {story_rules} {state}\r\n",
          story: "\nSTORY  "
        },
        shortPromptDefaults
      })
    ).toEqual({});
    expect(
      listChangedShortPrompts({
        editedShortPrompts: { casting: "LINE ONE\r\nLINE TWO" },
        shortPromptDefaults: {
          ...shortPromptDefaults,
          casting: "LINE ONE\nLINE TWO"
        }
      })
    ).toEqual({});
  });

  it("keeps every prompt that differs from its default", () => {
    expect(
      listChangedShortPrompts({
        editedShortPrompts: {
          chat: "PIRATE {story_rules} {state}",
          story: "HAIKU"
        },
        shortPromptDefaults
      })
    ).toEqual({ chat: "PIRATE {story_rules} {state}", story: "HAIKU" });
  });
});
