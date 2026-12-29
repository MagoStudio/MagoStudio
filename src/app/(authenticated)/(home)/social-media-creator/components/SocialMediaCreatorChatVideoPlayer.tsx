import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { Skeleton } from "@components/Skeleton";
import { Text } from "@components/Text";
import { useCachedShortVideoThumbnail } from "@domains/socialMediaCreator/useCachedShortVideoThumbnail";
import { hasSignedLinkExpired } from "@domains/socialMediaCreator/utils/hasSignedLinkExpired";
import { useHasElementStayedOnScreen } from "@home/social-media-creator/useHasElementStayedOnScreen";
import { useLoadShortVideoFileForShareSheet } from "@home/social-media-creator/useLoadShortVideoFileForShareSheet";
import { useSaveShortVideoThroughShareSheetOrDownload } from "@home/social-media-creator/useSaveShortVideoThroughShareSheetOrDownload";
import { useShortVideoFilesLoadedForShareSheet } from "@home/social-media-creator/useShortVideoFilesLoadedForShareSheet";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { SocialMediaCreatorFullWindowShortVideo } from "./SocialMediaCreatorFullWindowShortVideo";
import { SocialMediaCreatorFullWindowViewer } from "./SocialMediaCreatorFullWindowViewer";

const removeLinkSignature = (videoUrl: string) => videoUrl.split("?")[0];

const SHOW_OPENING_FRAME_LINK_ENDING = "#t=0.1";
const VIDEO_CARD_STAY_ON_SCREEN_BEFORE_THUMBNAIL_LOADS_MS = 400;

const previewPictureClassName =
  "aspect-[9/16] w-44 cursor-pointer rounded-lg bg-surface-primary object-cover";

type Props = {
  shortId: string | undefined;
  isShortLocal: boolean;
  assetId: string;
  versionKey?: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  makingTimeLabel: string | null;
  videoModelName: string | null;
  downloadFileName: string;
  onVideoLinkExpired: () => void;
};

export const SocialMediaCreatorChatVideoPlayer: React.FC<Props> = ({
  shortId,
  isShortLocal,
  assetId,
  versionKey = assetId,
  videoUrl,
  thumbnailUrl,
  makingTimeLabel,
  videoModelName,
  downloadFileName,
  onVideoLinkExpired
}) => {
  const { t } = useTranslation();
  const [isFullWindowPlayerOpen, setIsFullWindowPlayerOpen] = useState(false);
  const { ref: videoCardRef, hasElementStayedOnScreen: hasVideoCardBeenSeen } =
    useHasElementStayedOnScreen({
      stayDurationMs: VIDEO_CARD_STAY_ON_SCREEN_BEFORE_THUMBNAIL_LOADS_MS
    });
  const {
    thumbnailObjectUrl,
    hasThumbnailFailedToLoad,
    markThumbnailUnshowable
  } = useCachedShortVideoThumbnail({
    assetId: versionKey,
    thumbnailUrl,
    isThumbnailNeeded: hasVideoCardBeenSeen
  });
  const isThumbnailShown = thumbnailUrl !== null && !hasThumbnailFailedToLoad;
  const [loadedThumbnailObjectUrl, setLoadedThumbnailObjectUrl] = useState<
    string | null
  >(null);
  const [isVideoDownloading, setIsVideoDownloading] = useState(false);
  const saveShortVideo = useSaveShortVideoThroughShareSheetOrDownload();
  const [steadyVideoUrl, setSteadyVideoUrl] = useState(videoUrl);
  const [hasSteadyVideoLinkExpired, setHasSteadyVideoLinkExpired] =
    useState(false);
  const isDifferentVideo =
    removeLinkSignature(steadyVideoUrl) !== removeLinkSignature(videoUrl);
  const isFreshLinkForExpiredVideo =
    hasSteadyVideoLinkExpired && videoUrl !== steadyVideoUrl;
  const [videoAspectRatio, setVideoAspectRatio] = useState<number | null>(null);
  if (isDifferentVideo) setVideoAspectRatio(null);
  if (isDifferentVideo || isFreshLinkForExpiredVideo) {
    setSteadyVideoUrl(videoUrl);
    setHasSteadyVideoLinkExpired(false);
  }
  const [videoUrlWithFileSettled, setVideoUrlWithFileSettled] = useState<
    string | null
  >(null);
  const isPreviewPictureLoading = isThumbnailShown
    ? thumbnailObjectUrl === undefined ||
      loadedThumbnailObjectUrl !== thumbnailObjectUrl
    : videoUrlWithFileSettled !== steadyVideoUrl;
  const loadShortVideoFileForShareSheet = useLoadShortVideoFileForShareSheet();
  const isShortVideoFileLoadedForShareSheet =
    useShortVideoFilesLoadedForShareSheet([steadyVideoUrl]);
  const saveOrDownloadAriaLabel = isShortVideoFileLoadedForShareSheet(
    steadyVideoUrl
  )
    ? t("social_media_creator.videoPlayer.saveVideo.ariaLabel")
    : t("social_media_creator.videoPlayer.download.ariaLabel");
  const previewVideoUrlShowingOpeningFrame = `${steadyVideoUrl}${SHOW_OPENING_FRAME_LINK_ENDING}`;
  const previewPictureShape =
    videoAspectRatio === null ? undefined : { aspectRatio: videoAspectRatio };

  const markVideoFileSettled = () => setVideoUrlWithFileSettled(steadyVideoUrl);

  const recordThumbnailShapeAndMarkLoaded = (
    loadedThumbnail: HTMLImageElement
  ) => {
    const hasThumbnailDimensions =
      loadedThumbnail.naturalWidth > 0 && loadedThumbnail.naturalHeight > 0;
    if (hasThumbnailDimensions)
      setVideoAspectRatio(
        loadedThumbnail.naturalWidth / loadedThumbnail.naturalHeight
      );
    setLoadedThumbnailObjectUrl(loadedThumbnail.currentSrc);
  };

  const openFullWindowPlayer = () => {
    setIsFullWindowPlayerOpen(true);
    loadShortVideoFileForShareSheet(steadyVideoUrl);
  };

  const recordVideoShapeAndMarkSettled = (loadedVideo: HTMLVideoElement) => {
    const hasVideoDimensions =
      loadedVideo.videoWidth > 0 && loadedVideo.videoHeight > 0;
    if (hasVideoDimensions)
      setVideoAspectRatio(loadedVideo.videoWidth / loadedVideo.videoHeight);
    markVideoFileSettled();
  };

  const stopLoadingAndAskForFreshLinkWhenExpired = () => {
    markVideoFileSettled();
    askForFreshLinkWhenExpired();
  };

  const askForFreshLinkWhenExpired = () => {
    if (!hasSignedLinkExpired({ signedUrl: steadyVideoUrl, nowMs: Date.now() }))
      return;
    setHasSteadyVideoLinkExpired(true);
    onVideoLinkExpired();
  };

  const downloadShownVideo = () => {
    setIsVideoDownloading(true);
    void saveShortVideo({
      shortId,
      isShortLocal,
      assetId,
      videoUrl: steadyVideoUrl,
      filename: downloadFileName
    }).finally(() => setIsVideoDownloading(false));
  };

  return (
    <div
      ref={videoCardRef}
      data-testid="social-media-creator-chat-video-card"
      className="flex flex-col items-start gap-1.5"
    >
      <div className="relative">
        {isThumbnailShown ? (
          <img
            data-testid="social-media-creator-chat-video-thumbnail"
            src={thumbnailObjectUrl}
            alt=""
            onLoad={(event) =>
              recordThumbnailShapeAndMarkLoaded(event.currentTarget)
            }
            onError={markThumbnailUnshowable}
            onClick={openFullWindowPlayer}
            style={previewPictureShape}
            className={previewPictureClassName}
          />
        ) : (
          <video
            data-testid="social-media-creator-chat-video"
            src={previewVideoUrlShowingOpeningFrame}
            playsInline
            preload="metadata"
            onLoadedMetadata={(event) =>
              recordVideoShapeAndMarkSettled(event.currentTarget)
            }
            onError={stopLoadingAndAskForFreshLinkWhenExpired}
            onClick={openFullWindowPlayer}
            style={previewPictureShape}
            className={previewPictureClassName}
          />
        )}
        {isPreviewPictureLoading ? (
          <div
            data-testid="social-media-creator-chat-video-loading"
            className="pointer-events-none absolute inset-0"
          >
            <Skeleton variant="rounded" className="h-full w-full" />
          </div>
        ) : (
          <div
            data-testid="social-media-creator-chat-video-play"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <Icon
              iconSet="24-filled"
              iconName="play-forward"
              className="text-glyph-primary-on-pic"
            />
          </div>
        )}
        <IconActionButton
          data-testid="social-media-creator-chat-video-download"
          icon={<Icon iconSet="16" iconName="download" />}
          size="xs"
          variant="onImage"
          loading={isVideoDownloading}
          onPress={downloadShownVideo}
          aria-label={saveOrDownloadAriaLabel}
          className="absolute top-1.5 right-1.5"
        />
      </div>
      {makingTimeLabel && (
        <Text
          component="span"
          variant="xs"
          color="glyph-tertiary"
          data-testid="social-media-creator-chat-video-making-time"
        >
          {makingTimeLabel}
        </Text>
      )}
      {isFullWindowPlayerOpen && (
        <SocialMediaCreatorFullWindowViewer
          testId="social-media-creator-full-window-video"
          downloadTestId="social-media-creator-full-window-video-download"
          downloadAriaLabel={saveOrDownloadAriaLabel}
          closeAriaLabel={t("social_media_creator.videoPlayer.close.ariaLabel")}
          isDownloading={isVideoDownloading}
          onDownload={downloadShownVideo}
          onClose={() => setIsFullWindowPlayerOpen(false)}
        >
          <SocialMediaCreatorFullWindowShortVideo
            assetId={versionKey}
            signedVideoUrl={steadyVideoUrl}
            videoModelName={videoModelName}
            onError={askForFreshLinkWhenExpired}
          />
        </SocialMediaCreatorFullWindowViewer>
      )}
    </div>
  );
};
