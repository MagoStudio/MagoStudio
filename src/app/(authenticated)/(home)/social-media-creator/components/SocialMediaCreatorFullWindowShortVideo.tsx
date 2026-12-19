import { useShortVideoFileFromCacheWhileMounted } from "@domains/socialMediaCreator/useShortVideoFileFromCacheWhileMounted";

type Props = {
  assetId: string;
  signedVideoUrl: string;
  onError: () => void;
};

export const SocialMediaCreatorFullWindowShortVideo: React.FC<Props> = ({
  assetId,
  signedVideoUrl,
  onError
}) => {
  const cachedVideoObjectUrl = useShortVideoFileFromCacheWhileMounted({
    assetId,
    signedVideoUrl
  });
  const isReadingVideoFileFromCache = cachedVideoObjectUrl === undefined;
  const playedVideoUrl = isReadingVideoFileFromCache
    ? undefined
    : (cachedVideoObjectUrl ?? signedVideoUrl);

  return (
    <video
      data-testid="social-media-creator-full-window-video-player"
      src={playedVideoUrl}
      controls
      autoPlay
      playsInline
      onError={onError}
      className="h-full max-w-full rounded-lg object-contain"
    />
  );
};
