import {
  DEFAULT_SHORT_LENGTH_OPTION_KEY,
  IS_GENRE_ASKED_BEFORE_A_NEW_SHORT,
  SHORT_LENGTH_OPTION_KEYS,
  ShortLengthOptionKey,
  TEAM_ONLY_SHORT_LENGTH_OPTION_KEYS
} from "@domains/socialMediaCreator/constants";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { AttachedChatImage } from "./useSocialMediaCreatorChatImageAttachments";

export type SocialMediaCreatorFirstIdea = {
  messageText: string;
  images: AttachedChatImage[];
};

export const useSocialMediaCreatorFirstIdeaQuestions = ({
  isTeamMember,
  onIdeaReadyToSend
}: {
  isTeamMember: boolean;
  onIdeaReadyToSend: (firstIdea: SocialMediaCreatorFirstIdea) => void;
}) => {
  const { t } = useTranslation();
  const [ideaAwaitingGenre, setIdeaAwaitingGenre] = useState<string | null>(
    null
  );
  const [imagesAwaitingGenre, setImagesAwaitingGenre] = useState<
    AttachedChatImage[]
  >([]);
  const [chosenShortLengthKey, setChosenShortLengthKey] =
    useState<ShortLengthOptionKey>(DEFAULT_SHORT_LENGTH_OPTION_KEY);
  const isAwaitingGenre = ideaAwaitingGenre !== null;

  const shortLengthOptions = SHORT_LENGTH_OPTION_KEYS.filter(
    (shortLengthKey) =>
      isTeamMember ||
      !TEAM_ONLY_SHORT_LENGTH_OPTION_KEYS.includes(shortLengthKey)
  ).map((shortLengthKey) => ({
    key: shortLengthKey,
    label: t(`social_media_creator.lengthQuestion.options.${shortLengthKey}`)
  }));
  const chosenShortLengthLine = `${t("social_media_creator.lengthQuestion.question")}: ${t(
    `social_media_creator.lengthQuestion.options.${chosenShortLengthKey}`
  )}`;

  const sendIdeaWithGenreAndLength = ({
    messageText,
    images,
    genre
  }: SocialMediaCreatorFirstIdea & { genre: string | null }) => {
    const genreLine =
      genre === null
        ? null
        : `${t("social_media_creator.genreQuestion.question")}: ${genre}`;
    onIdeaReadyToSend({
      messageText: [messageText, genreLine, chosenShortLengthLine]
        .filter((messageLine): messageLine is string => messageLine !== null)
        .join("\n\n"),
      images
    });
  };

  const sendOrHoldFirstIdea = (firstIdea: SocialMediaCreatorFirstIdea) => {
    const isGenreLeftToTheAgent = !IS_GENRE_ASKED_BEFORE_A_NEW_SHORT;
    if (isGenreLeftToTheAgent) {
      sendIdeaWithGenreAndLength({ ...firstIdea, genre: null });
      return;
    }
    setIdeaAwaitingGenre(firstIdea.messageText);
    setImagesAwaitingGenre(firstIdea.images);
  };

  const sendTrendAsFirstIdea = ({
    trendTitle,
    trendPrompt
  }: {
    trendTitle: string;
    trendPrompt: string;
  }) =>
    sendIdeaWithGenreAndLength({
      messageText: trendPrompt,
      images: [],
      genre: trendTitle
    });

  const chooseGenreForIdea = (genre: string) => {
    if (ideaAwaitingGenre === null) return;
    sendIdeaWithGenreAndLength({
      messageText: ideaAwaitingGenre,
      images: imagesAwaitingGenre,
      genre
    });
    setIdeaAwaitingGenre(null);
    setImagesAwaitingGenre([]);
  };

  return {
    shortLengthOptions,
    chosenShortLengthKey,
    chooseShortLength: setChosenShortLengthKey,
    ideaAwaitingGenre,
    imagesAwaitingGenre,
    isAwaitingGenre,
    sendOrHoldFirstIdea,
    sendTrendAsFirstIdea,
    chooseGenreForIdea
  };
};
