import { describe, expect, test } from "vitest";

import { isVoiceCloneAllowedFromSamples } from "./isVoiceCloneAllowedFromSamples";
import { VOICE_CLONE_MIN_SPEECH_SECONDS } from "./voiceCloneLimits";

const readySample = (speechSeconds: number) => ({
  status: "ready" as const,
  speakerCount: 1,
  speechSeconds
});

describe("isVoiceCloneAllowedFromSamples", () => {
  test("enough speech and consent allow the clone", () => {
    expect(
      isVoiceCloneAllowedFromSamples({
        samples: [readySample(20), readySample(14)],
        isConsentGiven: true
      })
    ).toBe(true);
  });

  test("exactly the minimum speech is enough", () => {
    expect(
      isVoiceCloneAllowedFromSamples({
        samples: [readySample(VOICE_CLONE_MIN_SPEECH_SECONDS)],
        isConsentGiven: true
      })
    ).toBe(true);
  });

  test("less speech than the minimum is refused", () => {
    expect(
      isVoiceCloneAllowedFromSamples({
        samples: [readySample(VOICE_CLONE_MIN_SPEECH_SECONDS - 1)],
        isConsentGiven: true
      })
    ).toBe(false);
  });

  test("no consent is refused", () => {
    expect(
      isVoiceCloneAllowedFromSamples({
        samples: [readySample(40)],
        isConsentGiven: false
      })
    ).toBe(false);
  });

  test("a sample still uploading is refused", () => {
    expect(
      isVoiceCloneAllowedFromSamples({
        samples: [
          readySample(40),
          { status: "uploading", speakerCount: 0, speechSeconds: null }
        ],
        isConsentGiven: true
      })
    ).toBe(false);
  });

  test("an unreadable sample is refused", () => {
    expect(
      isVoiceCloneAllowedFromSamples({
        samples: [
          readySample(40),
          { status: "unreadable", speakerCount: 0, speechSeconds: null }
        ],
        isConsentGiven: true
      })
    ).toBe(false);
  });

  test("a sample with two speakers is refused, even with enough other speech", () => {
    expect(
      isVoiceCloneAllowedFromSamples({
        samples: [
          readySample(40),
          { status: "ready", speakerCount: 2, speechSeconds: 10 }
        ],
        isConsentGiven: true
      })
    ).toBe(false);
  });

  test("no samples are refused", () => {
    expect(
      isVoiceCloneAllowedFromSamples({ samples: [], isConsentGiven: true })
    ).toBe(false);
  });
});
