import { describe, expect, it } from "vitest";

import { resolveImageResultState } from "./resolveImageResultState";

describe("resolveImageResultState", () => {
  it("is finished once the render succeeded and has an image", () => {
    expect(resolveImageResultState("success", "https://image.png")).toBe(
      "finished"
    );
  });

  it("keeps generating while a successful render has no image yet", () => {
    expect(resolveImageResultState("success", undefined)).toBe("generating");
  });

  it.each(["failed", "timeout", "cancelled"])("is failed on %s", (status) => {
    expect(resolveImageResultState(status, undefined)).toBe("failed");
  });

  it.each([undefined, "created", "queued", "running"])(
    "is generating on %s",
    (status) => {
      expect(resolveImageResultState(status, undefined)).toBe("generating");
    }
  );
});
