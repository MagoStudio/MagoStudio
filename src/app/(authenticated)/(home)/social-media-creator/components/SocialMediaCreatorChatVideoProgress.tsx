import { Text } from "@components/Text";
import { ShortSceneTile } from "@domains/socialMediaCreator/utils/buildShortSceneTiles";
import { ShortVideoTimeLeft } from "@domains/socialMediaCreator/utils/pickShortVideoTimeLeft";
import { useTranslation } from "react-i18next";

import { SocialMediaCreatorChatSceneTileGrid } from "./SocialMediaCreatorChatSceneTileGrid";

type Props = {
  sceneTiles: ShortSceneTile[];
  areScenesBeingPutTogether: boolean;
  shortVideoTimeLeft: ShortVideoTimeLeft;
};

export const SocialMediaCreatorChatVideoProgress: React.FC<Props> = ({
  sceneTiles,
  areScenesBeingPutTogether,
  shortVideoTimeLeft
}) => {
  const { t } = useTranslation();
  const timeLabel =
    shortVideoTimeLeft.timeLeftKind === "minutesLeft"
      ? t("social_media_creator.videoWait.minutesLeft", {
          count: shortVideoTimeLeft.minutesLeft
        })
      : t(`social_media_creator.videoWait.${shortVideoTimeLeft.timeLeftKind}`);
  const readySceneCount = sceneTiles.filter(
    (sceneTile) => sceneTile.sceneRenderStatus === "ready"
  ).length;
  const sceneProgressLabel = areScenesBeingPutTogether
    ? t("social_media_creator.videoWait.allScenesReady", {
        count: sceneTiles.length
      })
    : t("social_media_creator.videoWait.scenesReady", {
        readyCount: readySceneCount,
        count: sceneTiles.length,
        timeLabel
      });

  return (
    <div
      data-testid="social-media-creator-chat-video-progress"
      className="flex flex-col gap-1.5"
    >
      <SocialMediaCreatorChatSceneTileGrid
        sceneTiles={sceneTiles}
        isVideoRunInProgress
      />
      <Text
        variant="md"
        color="glyph-tertiary"
        data-testid="social-media-creator-video-scene-progress"
      >
        {sceneProgressLabel}
      </Text>
      <Text variant="md" color="glyph-tertiary">
        {t("social_media_creator.videoWait.canLeave")}
      </Text>
    </div>
  );
};
