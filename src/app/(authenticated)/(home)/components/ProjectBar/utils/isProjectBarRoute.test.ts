import { describe, expect, it } from "vitest";

import { isProjectBarRoute } from "./isProjectBarRoute";

describe("isProjectBarRoute", () => {
  it.each([
    "/project/",
    "/project-timeline/",
    "/script-project/",
    "/generate-video/"
  ])("shows the project bar on %s", (pathname) => {
    expect(isProjectBarRoute(pathname)).toBe(true);
  });

  it.each([
    "/",
    "/projects/",
    "/payment/",
    "/plan/",
    "/pricing/",
    "/generate-video/projects/"
  ])("hides the project bar on %s", (pathname) => {
    expect(isProjectBarRoute(pathname)).toBe(false);
  });
});
