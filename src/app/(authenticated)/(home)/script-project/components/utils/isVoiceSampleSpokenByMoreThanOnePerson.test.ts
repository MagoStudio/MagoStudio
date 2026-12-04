import { describe, expect, test } from "vitest";

import { isVoiceSampleSpokenByMoreThanOnePerson } from "./isVoiceSampleSpokenByMoreThanOnePerson";

describe("isVoiceSampleSpokenByMoreThanOnePerson", () => {
  test("a ready sample with two speakers is", () => {
    expect(
      isVoiceSampleSpokenByMoreThanOnePerson({
        status: "ready",
        speakerCount: 2
      })
    ).toBe(true);
  });

  test("a ready sample with one speaker is not", () => {
    expect(
      isVoiceSampleSpokenByMoreThanOnePerson({
        status: "ready",
        speakerCount: 1
      })
    ).toBe(false);
  });

  test("a sample still being listened to is not, whatever it holds", () => {
    expect(
      isVoiceSampleSpokenByMoreThanOnePerson({
        status: "listening",
        speakerCount: 2
      })
    ).toBe(false);
  });
});
