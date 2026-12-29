import { describe, expect, it } from "vitest";

import { isFailedQuery } from "./isFailedQuery";

describe("isFailedQuery", () => {
  it("is true only for a query that ended in an error", () => {
    expect(isFailedQuery({ state: { status: "error" } })).toBe(true);
    expect(isFailedQuery({ state: { status: "pending" } })).toBe(false);
    expect(isFailedQuery({ state: { status: "success" } })).toBe(false);
  });
});
