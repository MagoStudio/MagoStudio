import { GhostButton } from "@components/GhostButton";
import {
  TREND_FRIENDS,
  TrendFriend
} from "@home/social-media-creator/hooks/useSocialMediaCreatorTrendFriendsQuestion";
import { cn } from "@utils";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

import { chatButtonSizeClassName } from "./chatButtonSizeClassName";
import { getChatGlassButtonClassName } from "./getChatGlassButtonClassName";
import { SocialMediaCreatorChatQuestion } from "./SocialMediaCreatorChatQuestion";
import { SocialMediaCreatorChatUserBubble } from "./SocialMediaCreatorChatUserBubble";

type Props = {
  trendTitle: string;
  friendsWithPicture: TrendFriend[];
  onAddPictureOfFriend: (trendFriend: TrendFriend, file: File) => void;
  onWriteNames: () => void;
  onChooseAnotherTrend: () => void;
};

export const SocialMediaCreatorTrendFriendsQuestion: React.FC<Props> = ({
  trendTitle,
  friendsWithPicture,
  onAddPictureOfFriend,
  onWriteNames,
  onChooseAnotherTrend
}) => {
  const { t } = useTranslation();
  const pictureFileInputRef = useRef<HTMLInputElement>(null);
  const friendBeingPicturedRef = useRef<TrendFriend>("me");

  return (
    <>
      <SocialMediaCreatorChatUserBubble text={trendTitle} images={[]} />
      <SocialMediaCreatorChatQuestion
        testId="batch-chat-trend-friends-question"
        questionText={t("social_media_creator.trends.friendsQuestion.question")}
        options={TREND_FRIENDS.map((trendFriend) => ({
          label: t(
            `social_media_creator.trends.friendsQuestion.picture.${trendFriend}`
          ),
          hint: t(
            `social_media_creator.trends.friendsQuestion.pictureHint.${trendFriend}`
          ),
          isCurrentAnswer: friendsWithPicture.includes(trendFriend),
          onAnswer: () => {
            friendBeingPicturedRef.current = trendFriend;
            pictureFileInputRef.current?.click();
          }
        }))}
        writeOwnWordsLabel={t(
          "social_media_creator.trends.friendsQuestion.writeNames"
        )}
        isDisabled={false}
        onWriteOwnWords={onWriteNames}
        buttonBesideWriteOwnWords={
          <GhostButton
            data-testid="batch-chat-choose-another-trend"
            className={cn(
              chatButtonSizeClassName,
              getChatGlassButtonClassName({ isMainAction: false })
            )}
            onPress={onChooseAnotherTrend}
          >
            {t(
              "social_media_creator.trends.friendsQuestion.chooseAnotherTrend"
            )}
          </GhostButton>
        }
      />
      <input
        ref={pictureFileInputRef}
        type="file"
        accept="image/*"
        hidden
        data-testid="batch-chat-trend-friend-picture-file-input"
        onChange={(event) => {
          const pictureFile = event.target.files?.[0];
          if (pictureFile)
            onAddPictureOfFriend(friendBeingPicturedRef.current, pictureFile);
          event.target.value = "";
        }}
      />
    </>
  );
};
