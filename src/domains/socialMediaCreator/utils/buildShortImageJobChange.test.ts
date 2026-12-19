import { describe, expect, it } from "vitest";

import { buildShortImageJobChange } from "./buildShortImageJobChange";

describe("buildShortImageJobChange", () => {
  it("keeps the character the image is for when the chosen job names one", () => {
    expect(
      buildShortImageJobChange({
        image: { subject: "Pepper" },
        chosenJob: "draw_from",
        rememberedSubject: undefined
      })
    ).toEqual({ job: "draw_from", subject: "Pepper" });
  });

  it("drops the character for a job that names none, and brings it back afterwards", () => {
    expect(
      buildShortImageJobChange({
        image: { subject: "Pepper" },
        chosenJob: "style",
        rememberedSubject: "Pepper"
      })
    ).toEqual({ job: "style", subject: "" });
    expect(
      buildShortImageJobChange({
        image: { subject: "" },
        chosenJob: "use_as_is",
        rememberedSubject: "Pepper"
      })
    ).toEqual({ job: "use_as_is", subject: "Pepper" });
  });

  it("names no character when none was ever known", () => {
    expect(
      buildShortImageJobChange({
        image: { subject: "" },
        chosenJob: "use_as_is",
        rememberedSubject: undefined
      })
    ).toEqual({ job: "use_as_is", subject: "" });
  });
});
