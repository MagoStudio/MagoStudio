import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

import { isVoiceLibraryUnavailableError } from "./isVoiceLibraryUnavailableError";

const axiosErrorWithStatus = (status: number) =>
  new AxiosError("Request failed", "ERR_BAD_RESPONSE", undefined, undefined, {
    data: {},
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() }
  });

describe("isVoiceLibraryUnavailableError", () => {
  it("a 503 means the voice library is unavailable", () => {
    expect(isVoiceLibraryUnavailableError(axiosErrorWithStatus(503))).toBe(
      true
    );
  });

  it("other failures do not", () => {
    expect(isVoiceLibraryUnavailableError(axiosErrorWithStatus(502))).toBe(
      false
    );
    expect(isVoiceLibraryUnavailableError(axiosErrorWithStatus(402))).toBe(
      false
    );
    expect(isVoiceLibraryUnavailableError(new Error("boom"))).toBe(false);
    expect(isVoiceLibraryUnavailableError(null)).toBe(false);
  });
});
