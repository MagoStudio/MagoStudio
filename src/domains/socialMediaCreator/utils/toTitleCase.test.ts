import { describe, expect, it } from "vitest";

import { toTitleCase } from "./toTitleCase";

describe("toTitleCase", () => {
  it("turns a shouted scene heading into a title", () => {
    expect(toTitleCase("KRAMPUS WORKSHOP")).toBe("Krampus Workshop");
  });
});
