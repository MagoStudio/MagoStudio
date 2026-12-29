import { useMountEffect } from "@hooks/useMountEffect";
import { useRef, useState } from "react";

import { AttachedChatImage } from "../useSocialMediaCreatorChatImageAttachments";
import { buildAttachedChatImage } from "../utils/buildAttachedChatImage";

export type TrendFriend = "me" | "friend";

export const TREND_FRIENDS: TrendFriend[] = ["me", "friend"];

type TrendAboutFriends = { trendTitle: string; trendPrompt: string };

type PictureByTrendFriend = Partial<Record<TrendFriend, AttachedChatImage>>;

export const useSocialMediaCreatorTrendFriendsQuestion = () => {
  const [trendAwaitingFriends, setTrendAwaitingFriends] =
    useState<TrendAboutFriends | null>(null);
  const [pictureByTrendFriend, setPictureByTrendFriend] =
    useState<PictureByTrendFriend>({});
  const createdPictureUrls = useRef(new Set<string>());

  useMountEffect(() => () => {
    createdPictureUrls.current.forEach((pictureUrl) =>
      URL.revokeObjectURL(pictureUrl)
    );
    createdPictureUrls.current.clear();
  });

  const buildPictureOfFriend = (file: File) => {
    const picture = buildAttachedChatImage(file);
    createdPictureUrls.current.add(picture.imageUrl);
    return picture;
  };

  const releasePictureOfFriend = (picture: AttachedChatImage | undefined) => {
    if (!picture) return;
    URL.revokeObjectURL(picture.imageUrl);
    createdPictureUrls.current.delete(picture.imageUrl);
  };

  const friendsPicturesInOrder = TREND_FRIENDS.flatMap(
    (trendFriend) => pictureByTrendFriend[trendFriend] ?? []
  );
  const friendsWithPicture = TREND_FRIENDS.filter(
    (trendFriend) => pictureByTrendFriend[trendFriend]
  );
  const friendsWithoutPicture = TREND_FRIENDS.filter(
    (trendFriend) => !pictureByTrendFriend[trendFriend]
  );

  const addPictureOfFriend = (trendFriend: TrendFriend, file: File) => {
    releasePictureOfFriend(pictureByTrendFriend[trendFriend]);
    setPictureByTrendFriend({
      ...pictureByTrendFriend,
      [trendFriend]: buildPictureOfFriend(file)
    });
  };

  const addPicturesOfFriendsWithoutPicture = (files: File[]) =>
    setPictureByTrendFriend({
      ...pictureByTrendFriend,
      ...Object.fromEntries(
        friendsWithoutPicture
          .slice(0, files.length)
          .map((trendFriend, fileIndex) => [
            trendFriend,
            buildPictureOfFriend(files[fileIndex])
          ])
      )
    });

  const removeFriendPicture = (imageId: string) => {
    releasePictureOfFriend(
      friendsPicturesInOrder.find((picture) => picture.imageId === imageId)
    );
    setPictureByTrendFriend(
      Object.fromEntries(
        Object.entries(pictureByTrendFriend).filter(
          ([, picture]) => picture.imageId !== imageId
        )
      )
    );
  };

  const closeFriendsQuestionAfterSending = () => {
    setTrendAwaitingFriends(null);
    setPictureByTrendFriend({});
  };

  const closeFriendsQuestion = () => {
    friendsPicturesInOrder.forEach(releasePictureOfFriend);
    closeFriendsQuestionAfterSending();
  };

  return {
    trendAwaitingFriends,
    askWhoTheFriendsAre: setTrendAwaitingFriends,
    closeFriendsQuestion,
    closeFriendsQuestionAfterSending,
    friendsWithPicture,
    friendsPicturesInOrder,
    doBothFriendsHavePicture: friendsWithoutPicture.length === 0,
    addPictureOfFriend,
    addPicturesOfFriendsWithoutPicture,
    removeFriendPicture
  };
};
