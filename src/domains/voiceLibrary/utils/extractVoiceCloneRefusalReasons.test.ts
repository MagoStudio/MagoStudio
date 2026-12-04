import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

import { extractVoiceCloneRefusalReasons } from "./extractVoiceCloneRefusalReasons";

const axiosErrorWith = (status: number, data: unknown) =>
  new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    data,
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() }
  });

describe("extractVoiceCloneRefusalReasons", () => {
  it("reads why the backend refused the clone", () => {
    expect(
      extractVoiceCloneRefusalReasons(
        axiosErrorWith(400, {
          message: "not enough speech",
          readiness: {
            speech_s: 26,
            needed_s: 30,
            ready: false,
            blocked: ["4s more speech needed"]
          }
        })
      )
    ).toEqual(["4s more speech needed"]);
  });

  it("gives nothing for a 400 without readiness", () => {
    expect(
      extractVoiceCloneRefusalReasons(axiosErrorWith(400, { message: "bad" }))
    ).toEqual([]);
  });

  it("gives nothing for a provider failure", () => {
    expect(
      extractVoiceCloneRefusalReasons(
        axiosErrorWith(502, {
          readiness: { blocked: ["ignored"] }
        })
      )
    ).toEqual([]);
  });

  it("gives nothing for an error that is not a request error", () => {
    expect(extractVoiceCloneRefusalReasons(new Error("boom"))).toEqual([]);
  });
});
