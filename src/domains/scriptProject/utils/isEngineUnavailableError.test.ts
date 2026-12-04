import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

import { isEngineUnavailableError } from "./isEngineUnavailableError";

const axiosErrorWithStatus = (status: number) =>
  new AxiosError("Request failed", "ERR_BAD_RESPONSE", undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { message: "runmux_seedance_2_5 is not available right now" }
  });

describe("isEngineUnavailableError", () => {
  it("recognises the backend's 503", () => {
    expect(isEngineUnavailableError(axiosErrorWithStatus(503))).toBe(true);
  });

  it.each([400, 402, 500])("ignores a %s", (status) => {
    expect(isEngineUnavailableError(axiosErrorWithStatus(status))).toBe(false);
  });

  it("ignores an error that never reached the backend", () => {
    expect(isEngineUnavailableError(new Error("Network Error"))).toBe(false);
  });
});
