import { describe, expect, it } from "vitest";

import { stripReferenceTagsFromPrompt } from "./stripReferenceTagsFromPrompt";

describe("stripReferenceTagsFromPrompt", () => {
  it("removes a tag in the middle of a sentence without leaving a double space", () => {
    expect(
      stripReferenceTagsFromPrompt(
        "From the first frame @Image1 the ball rolls"
      )
    ).toBe("From the first frame the ball rolls");
  });

  it("removes a leading tag and several tags", () => {
    expect(
      stripReferenceTagsFromPrompt("@Image1 slides toward @Image2, slowly")
    ).toBe("slides toward slowly");
  });

  it.each([
    ["The ball (@Image1) rolls to @Image2's edge", "The ball rolls to edge"],
    ["The ball [@Video1] rolls", "The ball rolls"],
    ["Start with @Image1, then rolls", "Start with then rolls"],
    ["A ball   rolls @Image1  slowly", "A ball rolls slowly"],
    ["  @Image1 rolls\n   @Image2 stops  ", "rolls\nstops"],
    ["Keep (this) and [that] @Image3", "Keep (this) and [that]"]
  ])("cleans the debris a tag leaves: %j", (prompt, expected) => {
    expect(stripReferenceTagsFromPrompt(prompt)).toBe(expected);
  });

  it("leaves a prompt without tags unchanged", () => {
    expect(
      stripReferenceTagsFromPrompt("The ball rolls. One continuous shot.")
    ).toBe("The ball rolls. One continuous shot.");
  });

  it("removes a tag at the end of the prompt", () => {
    expect(stripReferenceTagsFromPrompt("The ball rolls toward @Image2")).toBe(
      "The ball rolls toward"
    );
  });

  it("removes two-digit image tags and video and audio tags, in any case", () => {
    expect(
      stripReferenceTagsFromPrompt("@Image10 meets @Video1 and @audio3 plays")
    ).toBe("meets and plays");
  });

  it("leaves an email address and other @ words alone", () => {
    expect(
      stripReferenceTagsFromPrompt("Write user@example.com on the sign @home")
    ).toBe("Write user@example.com on the sign @home");
  });
});
