import { describe, expect, it } from "vitest";

import { resolveSheetImageFrameAspectClassName } from "./resolveSheetImageFrameAspectClassName";

describe("resolveSheetImageFrameAspectClassName", () => {
  it.each([
    {
      case: "environment version in a landscape project follows the project at 16:9",
      isPinned: false,
      isProjectOutputLandscape: true,
      doesSheetGroupFollowProjectFormat: true,
      isWideEnvironmentVersion: false,
      expected: "aspect-video"
    },
    {
      case: "pinned environment in a landscape project follows the project at 16:9",
      isPinned: true,
      isProjectOutputLandscape: true,
      doesSheetGroupFollowProjectFormat: true,
      isWideEnvironmentVersion: false,
      expected: "aspect-video"
    },
    {
      case: "character or prop in a landscape project is squarer at 4:3",
      isPinned: false,
      isProjectOutputLandscape: true,
      doesSheetGroupFollowProjectFormat: false,
      isWideEnvironmentVersion: false,
      expected: "aspect-[4/3]"
    },
    {
      case: "pinned character or prop in a landscape project is squarer at 4:3",
      isPinned: true,
      isProjectOutputLandscape: true,
      doesSheetGroupFollowProjectFormat: false,
      isWideEnvironmentVersion: false,
      expected: "aspect-[4/3]"
    },
    {
      case: "environment version in a portrait project is tall at 5:8",
      isPinned: false,
      isProjectOutputLandscape: false,
      doesSheetGroupFollowProjectFormat: true,
      isWideEnvironmentVersion: false,
      expected: "aspect-[5/8]"
    },
    {
      case: "character or prop version in a portrait project is squarer at 3:4",
      isPinned: false,
      isProjectOutputLandscape: false,
      doesSheetGroupFollowProjectFormat: false,
      isWideEnvironmentVersion: false,
      expected: "aspect-[3/4]"
    },
    {
      case: "pinned version in a portrait project stays square",
      isPinned: true,
      isProjectOutputLandscape: false,
      doesSheetGroupFollowProjectFormat: true,
      isWideEnvironmentVersion: false,
      expected: "aspect-square"
    },
    {
      case: "wide environment version is a 5:2 strip whatever the project format",
      isPinned: true,
      isProjectOutputLandscape: false,
      doesSheetGroupFollowProjectFormat: true,
      isWideEnvironmentVersion: true,
      expected: "aspect-[5/2]"
    }
  ])("$case", ({ expected, ...frame }) => {
    expect(resolveSheetImageFrameAspectClassName(frame)).toBe(expected);
  });
});
