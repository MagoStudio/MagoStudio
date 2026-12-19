import { afterEach, expect, it, vi } from "vitest";

import { pendingGenerateVideoAttempts } from "./pendingGenerateVideoAttempts";

afterEach(() => vi.restoreAllMocks());

it("remembers the destination when session storage is full and clears it after success", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Storage is full", "QuotaExceededError");
  });
  const key = "pending-render";
  pendingGenerateVideoAttempts.set(key, "destination");
  expect(pendingGenerateVideoAttempts.get(key)).toBe("destination");
  pendingGenerateVideoAttempts.clear(key);
  expect(pendingGenerateVideoAttempts.get(key)).toBeNull();
});
