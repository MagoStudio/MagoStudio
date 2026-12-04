import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

import { extractVoiceLibraryErrorMessage } from "./extractVoiceLibraryErrorMessage";

const axiosErrorWith = (data: unknown) =>
  new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    data,
    status: 400,
    statusText: "Bad Request",
    headers: {},
    config: { headers: new AxiosHeaders() }
  });

describe("extractVoiceLibraryErrorMessage", () => {
  it("reads the backend's message", () => {
    expect(
      extractVoiceLibraryErrorMessage(
        axiosErrorWith({
          message: "the description must be 20–1000 characters"
        })
      )
    ).toBe("the description must be 20–1000 characters");
  });

  it("gives nothing for an error without one", () => {
    expect(extractVoiceLibraryErrorMessage(axiosErrorWith({}))).toBeUndefined();
    expect(extractVoiceLibraryErrorMessage(new Error("boom"))).toBeUndefined();
  });
});
