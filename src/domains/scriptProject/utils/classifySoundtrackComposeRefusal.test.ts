import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

import { classifySoundtrackComposeRefusal } from "./classifySoundtrackComposeRefusal";

const backendRefusal = (status: number, data: unknown) =>
  new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data
  });

describe("classifySoundtrackComposeRefusal", () => {
  it("reads the backend's insufficient balance message as missing credits", () => {
    expect(
      classifySoundtrackComposeRefusal(
        backendRefusal(400, { message: "Insufficient balance" })
      )
    ).toBe("insufficientCredits");
  });

  it("treats any other 400 as a prompt the user has to edit", () => {
    expect(
      classifySoundtrackComposeRefusal(
        backendRefusal(400, {
          message: "Prompt is longer than 2000 characters"
        })
      )
    ).toBe("promptRejected");
  });

  it("treats rate limits and outages as a failure worth retrying", () => {
    expect(
      classifySoundtrackComposeRefusal(
        backendRefusal(429, { error: "Too many requests" })
      )
    ).toBe("composeFailed");
    expect(classifySoundtrackComposeRefusal(new Error("offline"))).toBe(
      "composeFailed"
    );
  });
});
