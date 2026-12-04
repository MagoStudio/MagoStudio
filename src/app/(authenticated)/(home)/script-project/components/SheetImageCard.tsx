import { AnimatedGradient } from "@components/AnimatedGradient";
import { ImageThumbnail } from "@components/ImageThumbnail";
import { Text } from "@components/Text";
import { useCachedImageUrl } from "@domains/asset/useCachedImageUrl";
import { toDesktopCloudStorageUrl } from "@domains/asset/utils/toDesktopCloudStorageUrl";
import { SheetImageUrls } from "@domains/scriptProject/utils/buildSheetImageUrlIndex";
import { isSheetImageSuccessful } from "@domains/scriptProject/utils/findNewestSuccessfulSheetImage";
import { isSheetImageRendering } from "@domains/scriptProject/utils/isSheetImageRendering";
import { SheetImage } from "@schemas/scriptProject";
import { cn } from "@utils";
import { useTranslation } from "react-i18next";
import { useIntersectionObserver } from "usehooks-ts";

import { MiddleTruncatedText } from "./MiddleTruncatedText";
import { RenderMetricsBadge } from "./RenderMetricsBadge";
import { SheetImageRenderError } from "./SheetImageRenderError";
import { VersionNewTag } from "./VersionNewTag";

const VERSION_NAME_KEPT_END_CHARACTER_COUNT = 6;

type Props = {
  image: SheetImage;
  imageUrls: SheetImageUrls | undefined;
  isPinned: boolean;
  imageFrameAspectClassName: string;
  isEffective: boolean;
  isNewTagShown: boolean;
  versionInputsButton: React.ReactNode;
  onPin: () => void;
  onViewed: () => void;
};

export const SheetImageCard: React.FC<Props> = ({
  image,
  imageUrls,
  isPinned,
  imageFrameAspectClassName,
  isEffective,
  isNewTagShown,
  versionInputsButton,
  onPin,
  onViewed
}) => {
  const { t } = useTranslation();
  const hasRenderSucceeded = isSheetImageSuccessful(image);
  const isRenderInProgress = isSheetImageRendering(image);
  const { ref: visibilityRef, isIntersecting } = useIntersectionObserver({
    rootMargin: "160px"
  });
  const hasRenderFailed = !hasRenderSucceeded && !isRenderInProgress;
  const versionName = image.name ?? image.asset_id;
  const displayedImageUrl = imageUrls?.thumbnailUrl ?? imageUrls?.url;
  const isSheetImageZoomable = hasRenderSucceeded && !!displayedImageUrl;
  const cachedDisplayedImageUrl = useCachedImageUrl(
    displayedImageUrl,
    imageUrls?.thumbnailUrl ? `${image.asset_id}_thumb` : image.asset_id,
    isIntersecting
  );

  return (
    <div
      ref={visibilityRef}
      data-testid={`sheet-image-${image.asset_id}`}
      className="flex w-full min-w-0 flex-col gap-1.5 overflow-hidden rounded-xl bg-surface-primary pb-1.5"
      onClickCapture={() => {
        if (isNewTagShown) onViewed();
      }}
    >
      <div className="relative">
        <ImageThumbnail
          assetId={image.asset_id}
          src={
            isIntersecting && imageUrls?.url
              ? toDesktopCloudStorageUrl(imageUrls.url)
              : undefined
          }
          srcThumbnail={
            isIntersecting
              ? (cachedDisplayedImageUrl ??
                (displayedImageUrl &&
                  toDesktopCloudStorageUrl(displayedImageUrl)))
              : undefined
          }
          name={versionName}
          alt={versionName}
          isLoading={isRenderInProgress}
          isZoomButtonShown={false}
          zoomOnImageClick={
            isSheetImageZoomable
              ? {
                  ariaLabel: t(
                    "script_project.zoom_reference_button.ariaLabel",
                    {
                      name: versionName
                    }
                  ),
                  testId: `sheet-image-zoom-${image.asset_id}`
                }
              : undefined
          }
          classNames={{
            root: cn(
              "rounded-none bg-transparent hover:border-transparent",
              imageFrameAspectClassName
            )
          }}
        />
        {isRenderInProgress && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden bg-surface-primary">
            <AnimatedGradient />
          </div>
        )}
        {hasRenderFailed && (
          <div className="absolute inset-0 flex items-center justify-center">
            <SheetImageRenderError clipId={image.clip_id} />
          </div>
        )}
        {image.source === "render" && (
          <div className="absolute left-1 top-1 flex items-center gap-1">
            <RenderMetricsBadge
              assetId={image.asset_id}
              kind="image"
              hasRenderFinished={hasRenderSucceeded}
              className="static h-auto gap-1 px-1 py-0 text-2xs"
            />
            {isNewTagShown && (
              <VersionNewTag testId={`sheet-image-new-${image.asset_id}`} />
            )}
          </div>
        )}
        {isPinned && (
          <Text
            variant="2xs"
            color="glyph-primary-on-pic"
            className="pointer-events-none absolute right-1 top-1 rounded bg-element-additional-active px-1"
          >
            {t("script_project.pinned_badge.label")}
          </Text>
        )}
        {!isPinned && isEffective && (
          <Text
            variant="2xs"
            color="glyph-primary-on-pic"
            className="pointer-events-none absolute right-1 top-1 rounded bg-element-on-image px-1 backdrop-blur-xl"
          >
            {t("script_project.effective_badge.label")}
          </Text>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 px-1.5">
        <div className="flex min-w-0 items-center justify-between gap-1">
          <MiddleTruncatedText
            text={versionName}
            keptEndCharacterCount={VERSION_NAME_KEPT_END_CHARACTER_COUNT}
            variant="2xs"
            color="glyph-tertiary"
          />
          {isRenderInProgress && (
            <Text variant="2xs" color="glyph-tertiary" className="shrink-0">
              {t("script_project.version_not_ready.label")}
            </Text>
          )}
          {isPinned && versionInputsButton}
        </div>
        {!isPinned && (
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              disabled={!hasRenderSucceeded}
              onClick={onPin}
              data-testid={`sheet-image-pin-${image.asset_id}`}
              className={cn(
                "min-w-0 flex-1 rounded bg-element-primary px-1.5 py-0.5 text-2xs font-lato text-glyph-secondary transition-colors hover:bg-element-primary-active hover:text-glyph-primary",
                !hasRenderSucceeded && "cursor-default opacity-50"
              )}
            >
              {t("script_project.pin_button.label")}
            </button>
            {versionInputsButton}
          </div>
        )}
      </div>
    </div>
  );
};
