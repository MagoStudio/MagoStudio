import { ScriptChatMessageRow } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import {
  hasUserChosenToUploadExampleImages,
  isUploadExampleImagesChoice
} from "./hasUserChosenToUploadExampleImages";

const buildUserRow = (content: string): ScriptChatMessageRow => ({
  id: "row-1",
  role: "user",
  status: "COMPLETED",
  content,
  created_at: "2026-12-03T12:00:00Z"
});

describe("isUploadExampleImagesChoice", () => {
  it("matches the choice whatever its case and surrounding spaces", () => {
    expect(isUploadExampleImagesChoice("  upload Example images ")).toBe(true);
  });

  it("matches a pill answer, which carries its question before the option", () => {
    expect(
      isUploadExampleImagesChoice(
        "How do you want to set the look?: Upload example images"
      )
    ).toBe(true);
  });

  it("does not match other answers", () => {
    expect(isUploadExampleImagesChoice("Render a mood board")).toBe(false);
  });
});

describe("hasUserChosenToUploadExampleImages", () => {
  it("is true once the user picked Upload example images", () => {
    expect(
      hasUserChosenToUploadExampleImages([
        buildUserRow("A mill by a river"),
        buildUserRow("Upload example images")
      ])
    ).toBe(true);
  });

  it("is false before the user picks it", () => {
    expect(hasUserChosenToUploadExampleImages([buildUserRow("Skip")])).toBe(
      false
    );
  });
});
