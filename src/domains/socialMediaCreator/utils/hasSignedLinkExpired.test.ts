import { describe, expect, it } from "vitest";

import { hasSignedLinkExpired } from "./hasSignedLinkExpired";

const signedAtTwoFortyFour =
  "https://bucket.s3.amazonaws.com/video/render_output.mp4?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Date=20261204T144408Z&X-Amz-Expires=3600&X-Amz-Signature=abc";
const signedAtMs = Date.UTC(2026, 11, 4, 14, 44, 8);
const ONE_MINUTE_MS = 60_000;

describe("hasSignedLinkExpired", () => {
  it("keeps a link that is well inside its hour", () => {
    expect(
      hasSignedLinkExpired({
        signedUrl: signedAtTwoFortyFour,
        nowMs: signedAtMs + 30 * ONE_MINUTE_MS
      })
    ).toBe(false);
  });

  it("drops a link once its hour is over", () => {
    expect(
      hasSignedLinkExpired({
        signedUrl: signedAtTwoFortyFour,
        nowMs: signedAtMs + 73 * ONE_MINUTE_MS
      })
    ).toBe(true);
  });

  it("drops a link a minute before its hour is over, in case the user's clock runs late", () => {
    expect(
      hasSignedLinkExpired({
        signedUrl: signedAtTwoFortyFour,
        nowMs: signedAtMs + 59 * ONE_MINUTE_MS + 30_000
      })
    ).toBe(true);
  });

  it("never drops a link that carries no signing time", () => {
    expect(
      hasSignedLinkExpired({
        signedUrl: "https://cdn.mago.studio/video/render_output.mp4",
        nowMs: signedAtMs + 1000 * ONE_MINUTE_MS
      })
    ).toBe(false);
  });

  it("never drops a link that is only a path", () => {
    expect(
      hasSignedLinkExpired({
        signedUrl: "video/render_output.mp4",
        nowMs: signedAtMs
      })
    ).toBe(false);
  });
});
