import { describe, expect, it } from "vitest";

import { buildProjectHrefForType } from "./buildProjectHrefForType";

describe("buildProjectHrefForType", () => {
  it("sends a script-to-shots project to the four-tab UI", () => {
    expect(buildProjectHrefForType("p1", "script_to_shots")).toBe(
      "/script-project?projectId=p1"
    );
  });

  it("sends a text_to_video project to the Generate video page", () => {
    expect(buildProjectHrefForType("p 1", "text_to_video")).toBe(
      "/generate-video/?projectId=p%201"
    );
  });

  it("sends a timeline project to the editor", () => {
    expect(buildProjectHrefForType("p1", "timeline")).toBe(
      "/project?projectId=p1"
    );
  });

  it("sends an image project to the Image project page", () => {
    expect(buildProjectHrefForType("p1", "image")).toBe(
      "/image-project?projectId=p1"
    );
  });

  it("encodes the project id", () => {
    expect(buildProjectHrefForType("a b", "image")).toBe(
      "/image-project?projectId=a%20b"
    );
  });
});
