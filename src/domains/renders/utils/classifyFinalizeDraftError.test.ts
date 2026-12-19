import { AxiosError, AxiosHeaders, HttpStatusCode } from "axios";
import { describe, expect, it } from "vitest";

import { classifyFinalizeDraftError } from "./classifyFinalizeDraftError";

const backendError = (status: number, error: string) =>
  new AxiosError("Request failed", undefined, undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { error }
  });

describe("classifyFinalizeDraftError", () => {
  it("reads a 410 as an expired draft", () => {
    expect(
      classifyFinalizeDraftError(
        backendError(HttpStatusCode.Gone, "The draft has expired")
      )
    ).toBe("draft_expired");
  });

  it("reads a 409 naming the Safety setting as a Safety mismatch", () => {
    expect(
      classifyFinalizeDraftError(
        backendError(
          HttpStatusCode.Conflict,
          "This draft is incompatible with the current Safety setting"
        )
      )
    ).toBe("draft_incompatible_with_safety_setting");
  });

  it("reads any other 409 as finalize being unavailable", () => {
    expect(
      classifyFinalizeDraftError(
        backendError(
          HttpStatusCode.Conflict,
          "This draft has already been finalized"
        )
      )
    ).toBe("finalize_unavailable");
  });

  it("leaves a gateway outage retryable", () => {
    expect(
      classifyFinalizeDraftError(
        backendError(
          HttpStatusCode.ServiceUnavailable,
          "The original draft gateway is unavailable"
        )
      )
    ).toBe("retryable");
  });

  it("leaves a network failure retryable", () => {
    expect(classifyFinalizeDraftError(new Error("offline"))).toBe("retryable");
  });
});
