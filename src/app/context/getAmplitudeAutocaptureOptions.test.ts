import { describe, expect, it } from "vitest";

import { API_URL } from "@/lib/backend-api-client";

import { getAmplitudeAutocaptureOptions } from "./getAmplitudeAutocaptureOptions";

describe("getAmplitudeAutocaptureOptions", () => {
  it("restricts network capture to the backend API host", () => {
    const { networkTracking } = getAmplitudeAutocaptureOptions();

    expect(networkTracking.captureRules).toEqual([
      { hosts: [new URL(API_URL).hostname] }
    ]);
  });
});
