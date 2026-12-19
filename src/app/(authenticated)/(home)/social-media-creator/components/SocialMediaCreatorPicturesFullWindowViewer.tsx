import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { buildShortCastMemberImageFileName } from "@domains/socialMediaCreator/utils/buildShortCastMemberImageFileName";
import { downloadFile } from "@hooks/files/utils";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useEventListener } from "usehooks-ts";

import { SocialMediaCreatorFullWindowViewer } from "./SocialMediaCreatorFullWindowViewer";

export type FullWindowPicture = {
  pictureId: string;
  name: string;
  url: string;
  smallUrl?: string;
};

type Props = {
  pictures: FullWindowPicture[];
  shownPictureId: string;
  onShowPicture: (pictureId: string) => void;
  onClose: () => void;
};

const STEP_BY_ARROW_KEY: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1
};

export const SocialMediaCreatorPicturesFullWindowViewer: React.FC<Props> = ({
  pictures,
  shownPictureId,
  onShowPicture,
  onClose
}) => {
  const { t } = useTranslation();
  const [loadedPictureUrl, setLoadedPictureUrl] = useState<string | null>(null);
  const [downloadingPictureId, setDownloadingPictureId] = useState<
    string | null
  >(null);

  const shownPictureIndex = pictures.findIndex(
    (picture) => picture.pictureId === shownPictureId
  );
  const shownPicture = pictures[shownPictureIndex];

  const showPictureSteppedBy = (step: number) => {
    const pictureCount = pictures.length;
    const steppedIndex =
      (shownPictureIndex + step + pictureCount) % pictureCount;
    onShowPicture(pictures[steppedIndex].pictureId);
  };

  useEventListener("keydown", (keyboardEvent: KeyboardEvent) => {
    const step = STEP_BY_ARROW_KEY[keyboardEvent.key];
    const isArrowKeyMovingTextCaret =
      keyboardEvent.target instanceof HTMLElement &&
      (keyboardEvent.target.isContentEditable ||
        keyboardEvent.target instanceof HTMLInputElement ||
        keyboardEvent.target instanceof HTMLTextAreaElement);
    if (step === undefined || !shownPicture || isArrowKeyMovingTextCaret)
      return;
    keyboardEvent.preventDefault();
    showPictureSteppedBy(step);
  });

  if (!shownPicture) return null;

  const isSmallPictureShownWhileLoading =
    shownPicture.smallUrl !== undefined &&
    loadedPictureUrl !== shownPicture.url;
  const hasOtherPicturesToSwitchTo = pictures.length > 1;

  const downloadShownPicture = () => {
    const pictureId = shownPicture.pictureId;
    setDownloadingPictureId(pictureId);
    void downloadFile(
      shownPicture.url,
      buildShortCastMemberImageFileName({
        castMemberName: shownPicture.name,
        castMemberImageUrl: shownPicture.url
      })
    ).finally(() =>
      setDownloadingPictureId((currentPictureId) =>
        currentPictureId === pictureId ? null : currentPictureId
      )
    );
  };

  return (
    <SocialMediaCreatorFullWindowViewer
      testId="batch-chat-asset-full-window-image"
      downloadTestId="batch-chat-asset-full-window-download"
      downloadAriaLabel={t(
        "social_media_creator.assetImageViewer.download.ariaLabel"
      )}
      closeAriaLabel={t(
        "social_media_creator.assetImageViewer.close.ariaLabel"
      )}
      isDownloading={downloadingPictureId === shownPicture.pictureId}
      onDownload={downloadShownPicture}
      onClose={onClose}
    >
      {isSmallPictureShownWhileLoading && (
        <img
          data-testid="batch-chat-asset-full-window-small-image"
          src={shownPicture.smallUrl}
          alt=""
          className="pointer-events-none absolute inset-0 size-full object-contain p-6"
        />
      )}
      <img
        key={shownPicture.url}
        src={shownPicture.url}
        alt={shownPicture.name}
        className="relative max-h-full max-w-full rounded-lg object-contain"
        onLoad={() => setLoadedPictureUrl(shownPicture.url)}
      />
      {hasOtherPicturesToSwitchTo && (
        <>
          <IconActionButton
            data-testid="batch-chat-asset-full-window-previous"
            className="absolute top-1/2 left-2 -translate-y-1/2"
            icon={<Icon iconSet="16" iconName="chevron-left" />}
            size="xs"
            variant="onImage"
            onPress={() => showPictureSteppedBy(-1)}
            aria-label={t(
              "social_media_creator.assetImageViewer.previous.ariaLabel"
            )}
          />
          <IconActionButton
            data-testid="batch-chat-asset-full-window-next"
            className="absolute top-1/2 right-2 -translate-y-1/2"
            icon={<Icon iconSet="16" iconName="chevron-right" />}
            size="xs"
            variant="onImage"
            onPress={() => showPictureSteppedBy(1)}
            aria-label={t(
              "social_media_creator.assetImageViewer.next.ariaLabel"
            )}
          />
        </>
      )}
    </SocialMediaCreatorFullWindowViewer>
  );
};
