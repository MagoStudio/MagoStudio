import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

import { readSoundtrackRequestErrorMessage } from "./readSoundtrackRequestErrorMessage";

const axiosErrorWithBody = (status: number, data: unknown) =>
  new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data
  });

describe("readSoundtrackRequestErrorMessage", () => {
  it("reads the backend's message", () => {
    expect(
      readSoundtrackRequestErrorMessage(
        axiosErrorWithBody(400, { message: "Insufficient balance" })
      )
    ).toBe("Insufficient balance");
  });

  it("reads the rate limit's error field", () => {
    expect(
      readSoundtrackRequestErrorMessage(
        axiosErrorWithBody(429, { error: "Too many requests" })
      )
    ).toBe("Too many requests");
  });

  it("returns null when the body says nothing usable", () => {
    expect(
      readSoundtrackRequestErrorMessage(axiosErrorWithBody(500, "<html>"))
    ).toBeNull();
    expect(
      readSoundtrackRequestErrorMessage(
        axiosErrorWithBody(400, { message: " " })
      )
    ).toBeNull();
  });

  it("returns null for an error that did not come from a request", () => {
    expect(readSoundtrackRequestErrorMessage(new Error("boom"))).toBeNull();
  });
});
