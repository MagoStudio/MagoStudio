import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSystemBrowserOAuthTransport } from "./systemBrowserOAuthTransport";

type DeepLink = { action: string; params: Record<string, string> };

const GOOGLE_URL = new URL("https://accounts.google.com/o/oauth2/auth?state=1");
const CALLBACK_TIMEOUT_MS = 180_000;

const createHarness = () => {
  let deliver: (link: DeepLink) => void = () => undefined;
  const openInSystemBrowser = vi.fn();
  const transport = createSystemBrowserOAuthTransport({
    onDeepLink: (listener) => {
      deliver = listener;
      return () => undefined;
    },
    openInSystemBrowser
  });
  const startAttempt = () => {
    const redirectUrl = new URL(transport.getRedirectUrl());
    return {
      redirectUrl,
      params: Object.fromEntries(redirectUrl.searchParams),
      result: transport.open(GOOGLE_URL)
    };
  };
  return {
    openInSystemBrowser,
    startAttempt,
    deliver: (link: DeepLink) => deliver(link)
  };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("createSystemBrowserOAuthTransport", () => {
  it("opens the provider in the system browser and returns to mago://auth/", async () => {
    const { deliver, openInSystemBrowser, startAttempt } = createHarness();
    const { redirectUrl, params, result } = startAttempt();

    expect(redirectUrl.href).toMatch(/^mago:\/\/auth\/\?/);
    expect(openInSystemBrowser).toHaveBeenCalledWith(GOOGLE_URL.href);

    deliver({
      action: "auth",
      params: { ...params, rotating_token_nonce: "a+b/c=" }
    });

    const { callbackUrl } = await result;
    expect(new URL(callbackUrl).searchParams.get("rotating_token_nonce")).toBe(
      "a+b/c="
    );
  });

  it("ignores other deep links and links from an earlier attempt", async () => {
    const { deliver, startAttempt } = createHarness();
    const first = startAttempt();
    const firstRejection = expect(first.result).rejects.toThrow("replaced");
    const second = startAttempt();
    await firstRejection;

    deliver({ action: "other", params: second.params });
    deliver({
      action: "auth",
      params: { ...first.params, rotating_token_nonce: "stale" }
    });
    deliver({
      action: "auth",
      params: { ...second.params, rotating_token_nonce: "current" }
    });

    const { callbackUrl } = await second.result;
    expect(callbackUrl).toContain("rotating_token_nonce=current");
  });

  it("gives up when the browser never returns", async () => {
    const { startAttempt } = createHarness();
    const rejection = expect(startAttempt().result).rejects.toThrow(
      "timed out"
    );
    await vi.advanceTimersByTimeAsync(CALLBACK_TIMEOUT_MS);
    await rejection;
  });

  it("ignores a link when no sign-in is waiting", () => {
    const { deliver } = createHarness();
    expect(() => deliver({ action: "auth", params: {} })).not.toThrow();
  });
});
