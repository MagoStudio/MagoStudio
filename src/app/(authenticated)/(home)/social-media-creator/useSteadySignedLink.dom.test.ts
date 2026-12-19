import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSteadySignedLink } from "./useSteadySignedLink";

const SCENE_ONE_PATH =
  "https://bucket.s3.amazonaws.com/projects/short/scene-1/render_output.mp4";
const SCENE_TWO_PATH =
  "https://bucket.s3.amazonaws.com/projects/short/scene-2/render_output.mp4";
const SIGNED_AT = "20261210T150000Z";
const SIGNED_AT_MS = Date.UTC(2026, 11, 10, 15, 0, 0);
const VALID_FOR_SECONDS = 3600;

const signLink = (path: string, signature: string) =>
  `${path}?X-Amz-Date=${SIGNED_AT}&X-Amz-Expires=${VALID_FOR_SECONDS}&X-Amz-Signature=${signature}`;

const renderSteadyLink = (initialSignedUrl: string | null) =>
  renderHook(
    (latestSignedUrl: string | null) => useSteadySignedLink(latestSignedUrl),
    { initialProps: initialSignedUrl }
  );

describe("useSteadySignedLink", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(SIGNED_AT_MS + 60_000);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps the first link when the same video comes back re-signed", () => {
    const firstLink = signLink(SCENE_ONE_PATH, "first");
    const { result, rerender } = renderSteadyLink(firstLink);

    rerender(signLink(SCENE_ONE_PATH, "second"));

    expect(result.current.steadySignedUrl).toBe(firstLink);
  });

  it("takes the new link when it points at another video", () => {
    const { result, rerender } = renderSteadyLink(
      signLink(SCENE_ONE_PATH, "first")
    );
    const otherVideoLink = signLink(SCENE_TWO_PATH, "first");

    rerender(otherVideoLink);

    expect(result.current.steadySignedUrl).toBe(otherVideoLink);
  });

  it("starts showing the video once a link arrives", () => {
    const { result, rerender } = renderSteadyLink(null);
    const firstLink = signLink(SCENE_ONE_PATH, "first");

    rerender(firstLink);

    expect(result.current.steadySignedUrl).toBe(firstLink);
  });

  it("swaps to the latest link when the kept one has expired", () => {
    const firstLink = signLink(SCENE_ONE_PATH, "first");
    const { result, rerender } = renderSteadyLink(firstLink);
    const freshLink = signLink(SCENE_ONE_PATH, "fresh");
    rerender(freshLink);
    vi.setSystemTime(SIGNED_AT_MS + VALID_FOR_SECONDS * 1000);

    act(() => result.current.takeLatestLinkWhenSteadyLinkExpired());

    expect(result.current.steadySignedUrl).toBe(freshLink);
  });

  it("keeps the link after a load error while it is still valid", () => {
    const firstLink = signLink(SCENE_ONE_PATH, "first");
    const { result, rerender } = renderSteadyLink(firstLink);
    rerender(signLink(SCENE_ONE_PATH, "fresh"));

    act(() => result.current.takeLatestLinkWhenSteadyLinkExpired());

    expect(result.current.steadySignedUrl).toBe(firstLink);
  });
});
