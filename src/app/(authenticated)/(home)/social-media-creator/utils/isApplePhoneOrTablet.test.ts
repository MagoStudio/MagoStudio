import { describe, expect, it } from "vitest";

import { isApplePhoneOrTablet } from "./isApplePhoneOrTablet";

const IPHONE_USER_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const MAC_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const ANDROID_USER_AGENT =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

describe("isApplePhoneOrTablet", () => {
  it("is true on an iPhone", () => {
    expect(
      isApplePhoneOrTablet({ userAgent: IPHONE_USER_AGENT, maxTouchPoints: 5 })
    ).toBe(true);
  });

  it("is true on an iPad that reports itself as a Mac", () => {
    expect(
      isApplePhoneOrTablet({ userAgent: MAC_USER_AGENT, maxTouchPoints: 5 })
    ).toBe(true);
  });

  it("is false on a Mac without a touch screen", () => {
    expect(
      isApplePhoneOrTablet({ userAgent: MAC_USER_AGENT, maxTouchPoints: 0 })
    ).toBe(false);
  });

  it("is false on an Android phone", () => {
    expect(
      isApplePhoneOrTablet({ userAgent: ANDROID_USER_AGENT, maxTouchPoints: 5 })
    ).toBe(false);
  });
});
