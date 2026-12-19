import { AnimatedGradient } from "@components/AnimatedGradient";
import { Icon } from "@components/Icon";
import { ProgressBar } from "@components/ProgressBar";
import { Text } from "@components/Text";
import { ShortRenderStatus } from "@schemas/short";
import { useTranslation } from "react-i18next";

import { useSteadySignedLink } from "../useSteadySignedLink";

type Props = {
  sceneNumber: number;
  sceneRenderStatus: ShortRenderStatus;
  sceneVideoUrl: string | null;
  posterUrl: string | null;
  renderProgressPercent: number | null;
};

const CAT_LOADING_GIF_SRC = "/cat.gif";
const FLOWER_LOADING_GIF_SRC = "/flower.gif";

export const SocialMediaCreatorChatSceneTile: React.FC<Props> = ({
  sceneNumber,
  sceneRenderStatus,
  sceneVideoUrl,
  posterUrl,
  renderProgressPercent
}) => {
  const { t } = useTranslation();
  const sceneLabel = t("social_media_creator.videoWait.sceneLabel", {
    sceneNumber
  });
  const isSceneRendering = sceneRenderStatus === "rendering";
  const isSceneReady = sceneRenderStatus === "ready";
  const hasSceneFailed = sceneRenderStatus === "failed";
  const {
    steadySignedUrl: readySceneVideoUrl,
    takeLatestLinkWhenSteadyLinkExpired
  } = useSteadySignedLink(isSceneReady ? sceneVideoUrl : null);
  const readySceneFirstFrameUrl =
    isSceneReady && readySceneVideoUrl === null ? posterUrl : null;
  const isReadySceneWithoutPreview =
    isSceneReady &&
    readySceneVideoUrl === null &&
    readySceneFirstFrameUrl === null;
  const isOddSceneNumber = sceneNumber % 2 === 1;
  const renderingSceneLoadingGifSrc = isOddSceneNumber
    ? CAT_LOADING_GIF_SRC
    : FLOWER_LOADING_GIF_SRC;

  return (
    <div
      data-testid="social-media-creator-chat-scene-tile"
      data-scene-render-status={sceneRenderStatus}
      className="flex flex-col gap-1"
    >
      <div className="pointer-events-none relative aspect-[9/16] w-full overflow-hidden rounded-lg border border-glyph-invert-main bg-surface-primary">
        {isSceneRendering && (
          <>
            <AnimatedGradient />
            <div className="absolute inset-0 flex items-center justify-center">
              <img
                alt=""
                src={renderingSceneLoadingGifSrc}
                className="size-8 object-contain select-none"
              />
            </div>
            <div className="absolute inset-x-1.5 bottom-1.5">
              <ProgressBar
                progress={renderProgressPercent ?? 0}
                aria-label={sceneLabel}
                style={{ minWidth: 0 }}
              />
            </div>
          </>
        )}
        {readySceneVideoUrl !== null && (
          <video
            data-testid="social-media-creator-chat-scene-video"
            src={readySceneVideoUrl}
            poster={posterUrl ?? undefined}
            aria-label={sceneLabel}
            autoPlay
            muted
            loop
            playsInline
            onError={takeLatestLinkWhenSteadyLinkExpired}
            className="absolute inset-0 size-full object-cover"
          />
        )}
        {readySceneFirstFrameUrl !== null && (
          <img
            src={readySceneFirstFrameUrl}
            alt={sceneLabel}
            className="absolute inset-0 size-full object-cover"
          />
        )}
        {isReadySceneWithoutPreview && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Icon
              iconSet="16"
              iconName="checkmark"
              className="text-glyph-secondary"
            />
          </div>
        )}
        {hasSceneFailed && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Icon
              iconSet="16-filled"
              iconName="error"
              className="text-glyph-error"
            />
          </div>
        )}
      </div>
      <Text
        component="span"
        variant="xs"
        color="glyph-secondary"
        whiteSpace="nowrap"
        overflow="hidden"
        textOverflow="ellipsis"
      >
        {sceneLabel}
      </Text>
    </div>
  );
};
