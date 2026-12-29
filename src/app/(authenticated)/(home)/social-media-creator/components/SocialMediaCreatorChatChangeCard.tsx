import { Text } from "@components/Text";
import { ShortChatCardView } from "@domains/socialMediaCreator/utils/resolveShortChatCardView";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { SocialMediaCreatorChatChangePicture } from "./SocialMediaCreatorChatChangePicture";
import {
  FullWindowPicture,
  SocialMediaCreatorPicturesFullWindowViewer
} from "./SocialMediaCreatorPicturesFullWindowViewer";

type Props = {
  view: Extract<ShortChatCardView, { kind: "asset" }>;
};

const BEFORE_PICTURE_ID = "before";
const AFTER_PICTURE_ID = "after";

export const SocialMediaCreatorChatChangeCard: React.FC<Props> = ({ view }) => {
  const { t } = useTranslation();
  const [shownPictureId, setShownPictureId] = useState<string | null>(null);
  const isBeingDrawn =
    view.changeState === "drawing" || view.changeState === "queued";
  const title = view.name;
  const isWaitingForCurrentVersion = view.changeState === "queued";
  const keptBadge = view.isKeptAsUploaded
    ? t("social_media_creator.manual.changeCard.kept")
    : undefined;
  const hasBefore = view.beforeImageUrl !== null;
  const beforeLabel = t("social_media_creator.manual.changeCard.before");
  const afterLabel = t("social_media_creator.manual.changeCard.after");
  const beforePictureName = `${title} ${beforeLabel}`;
  const afterPictureName = hasBefore ? `${title} ${afterLabel}` : title;
  const listOpenablePicture = (
    pictureId: string,
    name: string,
    smallUrl: string | null,
    fullSizeUrl: string | null = null
  ): FullWindowPicture[] =>
    smallUrl === null
      ? []
      : [{ pictureId, name, url: fullSizeUrl ?? smallUrl, smallUrl }];
  const openablePictures = [
    ...listOpenablePicture(
      BEFORE_PICTURE_ID,
      beforePictureName,
      view.beforeImageUrl,
      view.beforeFullSizeImageUrl
    ),
    ...listOpenablePicture(
      AFTER_PICTURE_ID,
      afterPictureName,
      view.afterImageUrl,
      view.afterFullSizeImageUrl
    )
  ];

  return (
    <div
      data-testid="short-chat-change-card"
      data-change-state={view.changeState}
      aria-busy={isBeingDrawn}
      className="flex w-64 max-w-full flex-col gap-2"
    >
      <div className="flex items-baseline justify-between gap-2">
        <Text
          component="span"
          variant="sm"
          weight="semibold"
          color="glyph-primary"
        >
          {title}
        </Text>
        {isWaitingForCurrentVersion && (
          <Text component="span" variant="xs" color="glyph-secondary">
            {t("social_media_creator.manual.changeCard.queued")}
          </Text>
        )}
      </div>
      <div
        className={hasBefore ? "grid grid-cols-2 gap-2" : "grid grid-cols-1"}
      >
        {view.beforeImageUrl !== null && (
          <SocialMediaCreatorChatChangePicture
            imageUrl={view.beforeImageUrl}
            isBeingDrawn={false}
            label={beforeLabel}
            pictureName={beforePictureName}
            onOpen={() => setShownPictureId(BEFORE_PICTURE_ID)}
          />
        )}
        <SocialMediaCreatorChatChangePicture
          imageUrl={view.afterImageUrl}
          isBeingDrawn={isBeingDrawn}
          hasPictureFailed={view.changeState === "failed"}
          label={hasBefore ? afterLabel : title}
          pictureName={afterPictureName}
          badge={keptBadge}
          onOpen={() => setShownPictureId(AFTER_PICTURE_ID)}
        />
      </div>
      {shownPictureId !== null && (
        <SocialMediaCreatorPicturesFullWindowViewer
          pictures={openablePictures}
          shownPictureId={shownPictureId}
          onShowPicture={setShownPictureId}
          onClose={() => setShownPictureId(null)}
        />
      )}
    </div>
  );
};
