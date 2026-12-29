import { Icon } from "@components/Icon";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { SocialMediaCreatorOpenPictureButton } from "./SocialMediaCreatorOpenPictureButton";
import { SocialMediaCreatorPicturesFullWindowViewer } from "./SocialMediaCreatorPicturesFullWindowViewer";

export type ChatImage = {
  imageId: string;
  imageUrl: string;
  fullSizeImageUrl?: string;
  fileName: string;
};

type Props = {
  images: ChatImage[];
  onRemoveImage?: (imageId: string) => void;
};

export const SocialMediaCreatorChatImageThumbnails: React.FC<Props> = ({
  images,
  onRemoveImage
}) => {
  const { t } = useTranslation();
  const [shownPictureId, setShownPictureId] = useState<string | null>(null);

  return (
    <div
      data-testid="batch-chat-image-thumbnails"
      className="flex min-w-0 flex-wrap gap-x-1.5 gap-y-2 md:gap-2"
    >
      {images.map(({ imageId, imageUrl, fileName }) => (
        <div key={imageId} className="group relative">
          {imageUrl ? (
            <SocialMediaCreatorOpenPictureButton
              pictureName={fileName}
              className="rounded-lg"
              onOpen={() => setShownPictureId(imageId)}
            >
              <img
                src={imageUrl}
                alt={fileName}
                className="h-14 w-14 rounded-lg object-cover"
              />
            </SocialMediaCreatorOpenPictureButton>
          ) : (
            <div
              role="img"
              aria-label={t(
                "social_media_creator.batch.attachedImageUnavailable.label"
              )}
              data-testid="batch-chat-image-unavailable"
              className="flex h-14 w-14 items-center justify-center rounded-lg bg-element-tertiary text-glyph-secondary"
            >
              <Icon iconSet="24" iconName="broken-image" className="h-5 w-5" />
            </div>
          )}
          {onRemoveImage && (
            <button
              type="button"
              data-testid="batch-chat-remove-image"
              aria-label={t("social_media_creator.batch.removeImage.label")}
              onClick={() => onRemoveImage(imageId)}
              className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-element-primary bg-element-tertiary text-glyph-primary transition-colors hover:bg-glyph-stroke-2"
            >
              <Icon iconSet="16" iconName="cross" className="h-3 w-3" />
            </button>
          )}
        </div>
      ))}
      {shownPictureId !== null && (
        <SocialMediaCreatorPicturesFullWindowViewer
          pictures={images
            .filter((image) => image.imageUrl)
            .map((image) => ({
              pictureId: image.imageId,
              name: image.fileName,
              url: image.fullSizeImageUrl ?? image.imageUrl,
              smallUrl: image.imageUrl
            }))}
          shownPictureId={shownPictureId}
          onShowPicture={setShownPictureId}
          onClose={() => setShownPictureId(null)}
        />
      )}
    </div>
  );
};
