import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSocialMediaCreatorTrendFriendsQuestion } from "./useSocialMediaCreatorTrendFriendsQuestion";

const pictureFile = (fileName: string) =>
  new File(["picture"], fileName, { type: "image/png" });

describe("useSocialMediaCreatorTrendFriendsQuestion", () => {
  let createdPictureUrlCount = 0;
  beforeEach(() => {
    createdPictureUrlCount = 0;
    URL.createObjectURL = vi.fn(() => {
      createdPictureUrlCount += 1;
      return `blob:picture-${createdPictureUrlCount}`;
    });
    URL.revokeObjectURL = vi.fn();
  });

  it("keeps the user's picture first, whichever picture is added first", () => {
    const { result } = renderHook(() =>
      useSocialMediaCreatorTrendFriendsQuestion()
    );

    act(() =>
      result.current.addPictureOfFriend("friend", pictureFile("leo.png"))
    );
    expect(result.current.doBothFriendsHavePicture).toBe(false);
    act(() => result.current.addPictureOfFriend("me", pictureFile("mia.png")));

    expect(
      result.current.friendsPicturesInOrder.map(({ fileName }) => fileName)
    ).toEqual(["mia.png", "leo.png"]);
    expect(result.current.doBothFriendsHavePicture).toBe(true);
  });

  it("fills only the empty places when several pictures are added at once", () => {
    const { result } = renderHook(() =>
      useSocialMediaCreatorTrendFriendsQuestion()
    );

    act(() => result.current.addPictureOfFriend("me", pictureFile("mia.png")));
    act(() =>
      result.current.addPicturesOfFriendsWithoutPicture([
        pictureFile("leo.png"),
        pictureFile("extra.png")
      ])
    );

    expect(
      result.current.friendsPicturesInOrder.map(({ fileName }) => fileName)
    ).toEqual(["mia.png", "leo.png"]);
  });

  it("asks again for the right person when a picture is removed", () => {
    const { result } = renderHook(() =>
      useSocialMediaCreatorTrendFriendsQuestion()
    );
    act(() =>
      result.current.addPicturesOfFriendsWithoutPicture([
        pictureFile("mia.png"),
        pictureFile("leo.png")
      ])
    );

    act(() =>
      result.current.removeFriendPicture(
        result.current.friendsPicturesInOrder[0].imageId
      )
    );

    expect(result.current.friendsWithPicture).toEqual(["friend"]);
  });

  it("releases a picture's preview when it is replaced or removed", () => {
    const { result } = renderHook(() =>
      useSocialMediaCreatorTrendFriendsQuestion()
    );
    act(() => result.current.addPictureOfFriend("me", pictureFile("mia.png")));
    act(() => result.current.addPictureOfFriend("me", pictureFile("mia2.png")));

    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(
      "blob:picture-1"
    );

    act(() =>
      result.current.removeFriendPicture(
        result.current.friendsPicturesInOrder[0].imageId
      )
    );

    expect(URL.revokeObjectURL).toHaveBeenLastCalledWith("blob:picture-2");
  });

  it("releases every preview when another trend is chosen", () => {
    const { result } = renderHook(() =>
      useSocialMediaCreatorTrendFriendsQuestion()
    );
    act(() =>
      result.current.addPicturesOfFriendsWithoutPicture([
        pictureFile("mia.png"),
        pictureFile("leo.png")
      ])
    );

    act(() => result.current.closeFriendsQuestion());

    expect(vi.mocked(URL.revokeObjectURL).mock.calls).toEqual([
      ["blob:picture-1"],
      ["blob:picture-2"]
    ]);
    expect(result.current.friendsPicturesInOrder).toEqual([]);
  });

  it("keeps sent previews until the chat is left", () => {
    const { result, unmount } = renderHook(() =>
      useSocialMediaCreatorTrendFriendsQuestion()
    );
    act(() =>
      result.current.addPicturesOfFriendsWithoutPicture([
        pictureFile("mia.png"),
        pictureFile("leo.png")
      ])
    );

    act(() => result.current.closeFriendsQuestionAfterSending());

    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    expect(result.current.friendsPicturesInOrder).toEqual([]);

    unmount();

    expect(vi.mocked(URL.revokeObjectURL).mock.calls).toEqual([
      ["blob:picture-1"],
      ["blob:picture-2"]
    ]);
  });
});
