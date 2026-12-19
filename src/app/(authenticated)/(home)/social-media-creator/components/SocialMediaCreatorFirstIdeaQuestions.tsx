import { useTranslation } from "react-i18next";

import { useSocialMediaCreatorFirstIdeaQuestions } from "../useSocialMediaCreatorFirstIdeaQuestions";

import { SocialMediaCreatorChatMarkdown } from "./SocialMediaCreatorChatMarkdown";
import { SocialMediaCreatorChatUserBubble } from "./SocialMediaCreatorChatUserBubble";
import { SocialMediaCreatorGenrePicker } from "./SocialMediaCreatorGenrePicker";
import { SocialMediaCreatorOwnGenreField } from "./SocialMediaCreatorOwnGenreField";

type Props = {
  firstIdeaQuestions: ReturnType<
    typeof useSocialMediaCreatorFirstIdeaQuestions
  >;
};

export const SocialMediaCreatorFirstIdeaQuestions: React.FC<Props> = ({
  firstIdeaQuestions
}) => {
  const { t } = useTranslation();
  const {
    ideaAwaitingGenre,
    imagesAwaitingGenre,
    isAwaitingGenre,
    chooseGenreForIdea
  } = firstIdeaQuestions;

  if (ideaAwaitingGenre === null) return null;

  return (
    <>
      <SocialMediaCreatorChatUserBubble
        text={ideaAwaitingGenre}
        images={imagesAwaitingGenre}
      />
      {isAwaitingGenre && (
        <div
          data-testid="batch-chat-genre-question"
          className="flex flex-col gap-3"
        >
          <SocialMediaCreatorChatMarkdown
            markdown={t("social_media_creator.genreQuestion.label")}
          />
          <SocialMediaCreatorGenrePicker onChooseGenre={chooseGenreForIdea} />
          <SocialMediaCreatorOwnGenreField
            onChooseOwnGenre={chooseGenreForIdea}
          />
        </div>
      )}
    </>
  );
};
