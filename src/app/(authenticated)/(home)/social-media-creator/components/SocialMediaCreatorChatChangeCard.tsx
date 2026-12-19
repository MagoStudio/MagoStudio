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
  view: Extract<ShortChatCardView, { kind: "asset" | "scene" }>;
};

const BEFORE_PICTURE_ID = "before";
const AFTER_PICTURE_ID = "after";

const STATE_COLOR = {
  shown: "glyph-secondary",
  queued: "glyph-secondary",
  drawing: "glyph-secondary",
  updated: "glyph-success",
  failed: "glyph-error"
} as const;

export const SocialMediaCreatorChatChangeCard: React.FC<Props> = ({ view }) => {
  const { t } = useTranslation();
  const [shownPictureId, setShownPictureId] = useState<string | null>(null);
  const isBeingDrawn =
    view.changeState === "drawing" || view.changeState === "queued";
  const title =
    view.kind === "asset"
      ? view.name
      : t("social_media_creator.manual.changeCard.scene", {
          number: view.sceneNumber ?? ""
        });
  const stateLabel =
    view.changeState === "shown"
      ? null
      : t(`social_media_creator.manual.changeCard.${view.changeState}`);
  const keptBadge =
    view.kind === "asset" && view.isKeptAsUploaded
      ? t("social_media_creator.manual.changeCard.kept")
      : undefined;
  const afterImageUrl =
    view.kind === "asset" ? view.afterImageUrl : view.posterUrl;
  const hasBefore = view.kind === "asset" && view.beforeImageUrl !== null;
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
  const openablePictures =
    view.kind === "asset"
      ? [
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
        ]
      : listOpenablePicture(AFTER_PICTURE_ID, title, view.posterUrl);

  return (
    <div
      data-testid="short-chat-change-card"
      data-change-state={view.changeState}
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
        {stateLabel && (
          <Text
            component="span"
            variant="xs"
            color={STATE_COLOR[view.changeState]}
          >
            {stateLabel}
          </Text>
        )}
      </div>
      <div
        className={hasBefore ? "grid grid-cols-2 gap-2" : "grid grid-cols-1"}
      >
        {view.kind === "asset" && view.beforeImageUrl !== null && (
          <SocialMediaCreatorChatChangePicture
            imageUrl={view.beforeImageUrl}
            isBeingDrawn={false}
            label={beforeLabel}
            pictureName={beforePictureName}
            onOpen={() => setShownPictureId(BEFORE_PICTURE_ID)}
          />
        )}
        <SocialMediaCreatorChatChangePicture
          imageUrl={afterImageUrl}
          isBeingDrawn={isBeingDrawn}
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
