import { describe, expect, test } from "vitest";

import { findVoiceDesignDescriptionLengthProblem } from "./findVoiceDesignDescriptionLengthProblem";
import {
  ELEVENLABS_MAX_DESCRIPTION_CHARS,
  ELEVENLABS_MIN_DESCRIPTION_CHARS
} from "./voiceDesignDescriptionLimits";

describe("findVoiceDesignDescriptionLengthProblem", () => {
  test("a description under the provider's minimum is too short", () => {
    expect(
      findVoiceDesignDescriptionLengthProblem(
        "a".repeat(ELEVENLABS_MIN_DESCRIPTION_CHARS - 1)
      )
    ).toBe("tooShort");
  });

  test("an empty description is too short", () => {
    expect(findVoiceDesignDescriptionLengthProblem("")).toBe("tooShort");
  });

  test("surrounding spaces do not count towards the length", () => {
    expect(
      findVoiceDesignDescriptionLengthProblem(
        `   ${"a".repeat(ELEVENLABS_MIN_DESCRIPTION_CHARS - 1)}   `
      )
    ).toBe("tooShort");
  });

  test("descriptions at either limit are accepted", () => {
    expect(
      findVoiceDesignDescriptionLengthProblem(
        "a".repeat(ELEVENLABS_MIN_DESCRIPTION_CHARS)
      )
    ).toBeNull();
    expect(
      findVoiceDesignDescriptionLengthProblem(
        "a".repeat(ELEVENLABS_MAX_DESCRIPTION_CHARS)
      )
    ).toBeNull();
  });

  test("a description over the provider's maximum is too long", () => {
    expect(
      findVoiceDesignDescriptionLengthProblem(
        "a".repeat(ELEVENLABS_MAX_DESCRIPTION_CHARS + 1)
      )
    ).toBe("tooLong");
  });
});
