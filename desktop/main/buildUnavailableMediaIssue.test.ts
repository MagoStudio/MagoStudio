import { expect, it } from "vitest";

import { buildUnavailableMediaIssue } from "./buildUnavailableMediaIssue";

const mediaUrl = "mago-media://asset/clip";

it("names the missing file in plain words", () => {
  const error = Object.assign(new Error("ENOENT: no such file or directory"), {
    code: "ENOENT",
    path: "C:/videos/clip.mp4"
  });
  expect(buildUnavailableMediaIssue(mediaUrl, error)).toEqual({
    id: `media:${mediaUrl}`,
    kind: "asset",
    missingFilePath: "C:/videos/clip.mp4",
    message:
      "File not found. It was probably moved or deleted: C:/videos/clip.mp4"
  });
});

it("keeps the original reason for any other failure", () => {
  const issue = buildUnavailableMediaIssue(
    mediaUrl,
    Object.assign(new Error("EPERM: not permitted"), { code: "EPERM" })
  );
  expect(issue.missingFilePath).toBeUndefined();
  expect(issue.message).toContain("EPERM: not permitted");
});
