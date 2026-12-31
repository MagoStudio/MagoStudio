import { describe, expect, it, vi } from "vitest";

import { createNativeClerkRequestHooks } from "./nativeClerkRequestHooks";

const createHooks = (storedToken: string | null) => {
  const saveClientToken = vi.fn(async () => undefined);
  const hooks = createNativeClerkRequestHooks({
    readClientToken: async () => storedToken,
    saveClientToken
  });
  return { hooks, saveClientToken };
};

const createRequest = () => ({
  url: new URL("https://clerk.app.mago.studio/v1/client?a=1"),
  headers: { "content-type": "text/plain" } as HeadersInit,
  credentials: "include" as RequestCredentials
});

describe("createNativeClerkRequestHooks", () => {
  it("sends the stored token instead of cookies", async () => {
    const { hooks } = createHooks("client-token");
    const request = createRequest();
    await hooks.__internal_onBeforeRequest(request);

    const headers = new Headers(request.headers);
    expect(request.credentials).toBe("omit");
    expect(request.url.search).toBe("?a=1&_is_native=1");
    expect(headers.get("Authorization")).toBe("Bearer client-token");
    expect(headers.get("content-type")).toBe("text/plain");
  });

  it("sends no Authorization header before the first token", async () => {
    const { hooks } = createHooks(null);
    const request = createRequest();
    await hooks.__internal_onBeforeRequest(request);

    expect(new Headers(request.headers).has("Authorization")).toBe(false);
    expect(request.url.searchParams.get("_is_native")).toBe("1");
  });

  it("saves the token Clerk returns, with or without the Bearer prefix", async () => {
    const { hooks, saveClientToken } = createHooks(null);
    for (const Authorization of ["Bearer next-token", "next-token"]) {
      await hooks.__internal_onAfterResponse(createRequest(), {
        headers: new Headers({ Authorization })
      });
      expect(saveClientToken).toHaveBeenLastCalledWith("next-token");
    }
  });

  it("keeps the current token when a response carries none", async () => {
    const { hooks, saveClientToken } = createHooks("client-token");
    await hooks.__internal_onAfterResponse(createRequest(), {
      headers: new Headers()
    });
    expect(saveClientToken).not.toHaveBeenCalled();
  });
});
