import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getReferenceAudioClip } from "../api/getReferenceAudioClip";

import {
  REFERENCE_AUDIO_CLIP_POLL_INTERVAL_MS,
  useReferenceAudioClips
} from "./useReferenceAudioClips";

vi.mock("../api/getReferenceAudioClip", () => ({
  getReferenceAudioClip: vi.fn()
}));

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    {
      client: new QueryClient({ defaultOptions: { queries: { retry: false } } })
    },
    children
  );

const clipWithStatus = (status: "processing" | "ready") => ({
  isFileOnStorage: true as const,
  playableUrl: "https://s3/get",
  asset: {
    id: "clip-1",
    name: "chorus.mp3",
    type: "AUDIO" as const,
    data: { status, duration_s: 12.4 }
  }
});

describe("useReferenceAudioClips", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(getReferenceAudioClip).mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("polls a preparing clip and stops once it is ready", async () => {
    vi.mocked(getReferenceAudioClip)
      .mockResolvedValueOnce(clipWithStatus("processing"))
      .mockResolvedValue(clipWithStatus("ready"));

    const { result } = renderHook(
      () =>
        useReferenceAudioClips({
          assetIds: ["clip-1"],
          uploadingFileNameByAssetId: new Map()
        }),
      { wrapper }
    );

    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current[0]?.status).toBe("preparing");

    await act(() =>
      vi.advanceTimersByTimeAsync(REFERENCE_AUDIO_CLIP_POLL_INTERVAL_MS)
    );
    await waitFor(() =>
      expect(result.current[0]).toMatchObject({
        status: "ready",
        durationSeconds: 12.4
      })
    );

    await act(() =>
      vi.advanceTimersByTimeAsync(REFERENCE_AUDIO_CLIP_POLL_INTERVAL_MS * 3)
    );
    expect(getReferenceAudioClip).toHaveBeenCalledTimes(2);
  });
});
