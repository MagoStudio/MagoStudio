import { describe, expect, it } from "vitest";

import { keepFirstProjectOfEachId } from "./keepFirstProjectOfEachId";

describe("keepFirstProjectOfEachId", () => {
  it("drops a project that a later page lists again", () => {
    const projects = [
      { id: "a", name: "First page copy" },
      { id: "b", name: "B" },
      { id: "a", name: "Second page copy" }
    ];

    expect(keepFirstProjectOfEachId(projects)).toEqual([
      { id: "a", name: "First page copy" },
      { id: "b", name: "B" }
    ]);
  });
});
