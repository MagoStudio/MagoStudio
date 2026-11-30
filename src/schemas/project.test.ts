import { describe, expect, it } from "vitest";

import { ProjectSchema } from "./project";

const projectWithLocalH3Model = (localH3Model: string) => ({
  id: "project-1",
  name: "Local project",
  description: null,
  active: true,
  settings: { local_h3_model: localH3Model }
});

describe("saved local H3 step counts", () => {
  it.each([
    [2, 2],
    [3, 3],
    [4, 4],
    [8, 8],
    [12, 12],
    ["4", 4],
    [null, undefined],
    ["invalid", undefined],
    [false, undefined]
  ])("reads a project with stored steps %j", (stored, expected) => {
    const project = projectWithLocalH3Model("base");
    const parsed = ProjectSchema.parse({
      ...project,
      settings: {
        ...project.settings,
        local_h3_speedup: "model_settings",
        local_h3_steps: stored
      }
    });
    expect(parsed.settings.local_h3_steps).toBe(expected);
    expect(parsed.settings.local_h3_speedup).toBe("model_settings");
  });
});

describe("ProjectSchema local H3 model compatibility", () => {
  it.each(["base", "singularity", "hybrid", "quantfunc", "future-model"])(
    "keeps a project readable when an earlier or newer build persisted %s",
    (localH3Model) => {
      expect(
        ProjectSchema.parse(projectWithLocalH3Model(localH3Model)).settings
          .local_h3_model
      ).toBe(localH3Model);
    }
  );

  it("rejects a non-string legacy model value", () => {
    expect(() =>
      ProjectSchema.parse(projectWithLocalH3Model(42 as never))
    ).toThrow();
  });
});
