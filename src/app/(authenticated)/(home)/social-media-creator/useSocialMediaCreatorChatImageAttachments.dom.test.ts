import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSocialMediaCreatorChatImageAttachments } from "./useSocialMediaCreatorChatImageAttachments";

const onImageLimitWarning = vi.fn();

const buildImageFiles = (count: number, fileNamePrefix = "image") =>
  Array.from(
    { length: count },
    (_, index) =>
      new File(["x"], `${fileNamePrefix}-${index}.png`, { type: "image/png" })
  );

describe("useSocialMediaCreatorChatImageAttachments", () => {
  let createdPreviewUrlCount = 0;

  beforeEach(() => {
    createdPreviewUrlCount = 0;
    onImageLimitWarning.mockClear();
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
      createdPreviewUrlCount += 1;
      return `blob:preview-${createdPreviewUrlCount}`;
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps up to 20 attached images", () => {
    const { result } = renderHook(() =>
      useSocialMediaCreatorChatImageAttachments({ onImageLimitWarning })
    );

    act(() => result.current.attachImages(buildImageFiles(20)));

    expect(result.current.attachedImages).toHaveLength(20);
    expect(result.current.hasReachedAttachedImageLimit).toBe(true);
    expect(onImageLimitWarning).not.toHaveBeenCalled();
  });

  it("keeps the first 20 when more are attached, and says how many were dropped", () => {
    const { result } = renderHook(() =>
      useSocialMediaCreatorChatImageAttachments({ onImageLimitWarning })
    );

    act(() => result.current.attachImages(buildImageFiles(15, "first")));
    act(() => result.current.attachImages(buildImageFiles(10, "second")));

    expect(result.current.attachedImages).toHaveLength(20);
    expect(result.current.attachedImages[0].fileName).toBe("first-0.png");
    expect(result.current.attachedImages.at(-1)?.fileName).toBe("second-4.png");
    expect(onImageLimitWarning).toHaveBeenCalledTimes(1);
  });

  it("makes a preview only for the images it keeps", () => {
    const { result } = renderHook(() =>
      useSocialMediaCreatorChatImageAttachments({ onImageLimitWarning })
    );

    act(() => result.current.attachImages(buildImageFiles(30)));

    expect(URL.createObjectURL).toHaveBeenCalledTimes(20);
  });

  it("removes all images at once and frees their previews", () => {
    const { result } = renderHook(() =>
      useSocialMediaCreatorChatImageAttachments({ onImageLimitWarning })
    );
    act(() => result.current.attachImages(buildImageFiles(4)));

    act(() => result.current.removeAllAttachedImages());

    expect(result.current.attachedImages).toHaveLength(0);
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(4);
  });

  it("frees the preview of a removed image", () => {
    const { result } = renderHook(() =>
      useSocialMediaCreatorChatImageAttachments({ onImageLimitWarning })
    );
    act(() => result.current.attachImages(buildImageFiles(2)));
    const removedImage = result.current.attachedImages[0];

    act(() => result.current.removeAttachedImage(removedImage.imageId));

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(removedImage.imageUrl);
    expect(result.current.attachedImages).toHaveLength(1);
    expect(result.current.hasReachedAttachedImageLimit).toBe(false);
  });

  it("keeps the previews of cleared images, which the message being sent still shows", () => {
    const { result } = renderHook(() =>
      useSocialMediaCreatorChatImageAttachments({ onImageLimitWarning })
    );
    act(() => result.current.attachImages(buildImageFiles(2)));

    act(() => result.current.clearAttachedImages());

    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });

  it("frees every preview it made when the chat closes", () => {
    const { result, unmount } = renderHook(() =>
      useSocialMediaCreatorChatImageAttachments({ onImageLimitWarning })
    );
    act(() => result.current.attachImages(buildImageFiles(3)));
    act(() => result.current.clearAttachedImages());

    unmount();

    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(3);
  });
});
