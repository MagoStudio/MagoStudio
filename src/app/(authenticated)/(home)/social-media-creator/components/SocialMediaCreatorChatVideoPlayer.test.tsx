import "@config/i18n";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { SocialMediaCreatorChatVideoPlayer } from "./SocialMediaCreatorChatVideoPlayer";

const mocks = vi.hoisted(() => ({
  save: vi.fn().mockResolvedValue(undefined),
  thumbnail: vi.fn(() => ({})),
  playback: vi.fn(() => ({ videoFileSizeBytes: null }))
}));

vi.mock("@domains/socialMediaCreator/useCachedShortVideoThumbnail", () => ({
  useCachedShortVideoThumbnail: mocks.thumbnail
}));
vi.mock(
  "@domains/socialMediaCreator/useShortVideoFileFromCacheWhileMounted",
  () => ({
    useShortVideoFileFromCacheWhileMounted: mocks.playback
  })
);
vi.mock("../useSaveShortVideoThroughShareSheetOrDownload", () => ({
  useSaveShortVideoThroughShareSheetOrDownload: () => mocks.save
}));
vi.mock("../useLoadShortVideoFileForShareSheet", () => ({
  useLoadShortVideoFileForShareSheet: () => vi.fn()
}));
vi.mock("../useShortVideoFilesLoadedForShareSheet", () => ({
  useShortVideoFilesLoadedForShareSheet: () => () => false
}));

it("caches a look by version and reports both downloads against its video asset", async () => {
  render(
    <SocialMediaCreatorChatVideoPlayer
      shortId="story"
      isShortLocal={false}
      assetId="video"
      versionKey="look"
      videoUrl="https://cdn.example/look.mp4"
      thumbnailUrl={null}
      downloadFileName="story.mp4"
      makingTimeLabel={null}
      videoModelName={null}
      onVideoLinkExpired={vi.fn()}
    />
  );
  expect(mocks.thumbnail).toHaveBeenCalledWith(
    expect.objectContaining({ assetId: "look" })
  );
  fireEvent.click(
    screen.getByTestId("social-media-creator-chat-video-download")
  );
  await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce());
  fireEvent.click(screen.getByTestId("social-media-creator-chat-video"));
  expect(mocks.playback).toHaveBeenCalledWith(
    expect.objectContaining({ assetId: "look" })
  );
  fireEvent.click(
    screen.getByTestId("social-media-creator-full-window-video-download")
  );
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(2));
  for (const [request] of mocks.save.mock.calls) {
    expect(request).toMatchObject({ assetId: "video" });
  }
});
