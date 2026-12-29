import { Text } from "@components/Text";
import { useShortVideoFileFromCacheWhileMounted } from "@domains/socialMediaCreator/useShortVideoFileFromCacheWhileMounted";
import { formatMegabytes } from "@domains/socialMediaCreator/utils/formatMegabytes";
import { useTranslation } from "react-i18next";

type Props = {
  assetId: string;
  signedVideoUrl: string;
  videoModelName: string | null;
  onError: () => void;
};

export const SocialMediaCreatorFullWindowShortVideo: React.FC<Props> = ({
  assetId,
  signedVideoUrl,
  videoModelName,
  onError
}) => {
  const { t } = useTranslation();
  const { cachedVideoObjectUrl, videoFileSizeBytes } =
    useShortVideoFileFromCacheWhileMounted({ assetId, signedVideoUrl });
  const videoFileSize =
    videoFileSizeBytes === null
      ? null
      : t("social_media_creator.videoPlayer.fileSize", {
          megabytes: formatMegabytes(videoFileSizeBytes)
        });
  const videoCaption = [videoModelName, videoFileSize]
    .filter(Boolean)
    .join(" · ");
  const isReadingVideoFileFromCache = cachedVideoObjectUrl === undefined;
  const playedVideoUrl = isReadingVideoFileFromCache
    ? undefined
    : (cachedVideoObjectUrl ?? signedVideoUrl);

  return (
    <>
      <video
        data-testid="social-media-creator-full-window-video-player"
        src={playedVideoUrl}
        controls
        autoPlay
        playsInline
        onError={onError}
        className="h-full max-w-full rounded-lg object-contain"
      />
      {videoCaption && (
        <Text
          component="span"
          variant="sm"
          color="glyph-secondary"
          lineHeight="compact"
          data-testid="social-media-creator-full-window-video-caption"
          className="absolute bottom-1 left-4"
        >
          {videoCaption}
        </Text>
      )}
    </>
  );
};
