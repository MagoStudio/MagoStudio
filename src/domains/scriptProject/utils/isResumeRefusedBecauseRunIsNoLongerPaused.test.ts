import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

import { isResumeRefusedBecauseRunIsNoLongerPaused } from "./isResumeRefusedBecauseRunIsNoLongerPaused";

const buildAxiosError = (status: number, data: unknown) =>
  new AxiosError("request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data
  });

describe("isResumeRefusedBecauseRunIsNoLongerPaused", () => {
  it("is true for the backend's refusal of a run that is no longer paused", () => {
    expect(
      isResumeRefusedBecauseRunIsNoLongerPaused(
        buildAxiosError(400, {
          message: "Can only resume PAUSED plans, current: RUNNING"
        })
      )
    ).toBe(true);
  });

  it("is false for any other 400", () => {
    expect(
      isResumeRefusedBecauseRunIsNoLongerPaused(
        buildAxiosError(400, { message: "Insufficient balance" })
      )
    ).toBe(false);
    expect(
      isResumeRefusedBecauseRunIsNoLongerPaused(buildAxiosError(400, null))
    ).toBe(false);
  });

  it("is false for other statuses and for errors that are not HTTP errors", () => {
    expect(
      isResumeRefusedBecauseRunIsNoLongerPaused(
        buildAxiosError(503, {
          message: "Can only resume PAUSED plans, current: RUNNING"
        })
      )
    ).toBe(false);
    expect(
      isResumeRefusedBecauseRunIsNoLongerPaused(new Error("network"))
    ).toBe(false);
  });
});
