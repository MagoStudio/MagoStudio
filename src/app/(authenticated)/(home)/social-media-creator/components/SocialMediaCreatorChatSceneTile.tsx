import { Icon } from "@components/Icon";
import { ProgressBar } from "@components/ProgressBar";
import { Text } from "@components/Text";
import { ShortRenderStatus } from "@schemas/short";
import { cn } from "@utils";
import { useTranslation } from "react-i18next";

import { useSteadySignedLink } from "../useSteadySignedLink";

import { getChatPictureTileClassName } from "./getChatPictureTileClassName";
import { SocialMediaCreatorFailedPictureIcon } from "./SocialMediaCreatorFailedPictureIcon";
import { SocialMediaCreatorPaintingGradient } from "./SocialMediaCreatorPaintingGradient";

type Props = {
  sceneNumber: number;
  sceneRenderStatus: ShortRenderStatus;
  sceneVideoUrl: string | null;
  posterUrl: string | null;
  renderProgressPercent: number | null;
  isVideoRunInProgress: boolean;
};

const CAT_LOADING_GIF_SRC = "/cat.gif";
const FLOWER_LOADING_GIF_SRC = "/flower.gif";

export const SocialMediaCreatorChatSceneTile: React.FC<Props> = ({
  sceneNumber,
  sceneRenderStatus,
  sceneVideoUrl,
  posterUrl,
  renderProgressPercent,
  isVideoRunInProgress
}) => {
  const { t } = useTranslation();
  const sceneLabel = t("social_media_creator.videoWait.sceneLabel", {
    sceneNumber
  });
  const isSceneWaitingForItsTurn =
    sceneRenderStatus === "waiting" && isVideoRunInProgress;
  const isSceneBeingMade =
    sceneRenderStatus === "rendering" || isSceneWaitingForItsTurn;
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
      <div
        className={cn(
          "pointer-events-none aspect-[9/16]",
          getChatPictureTileClassName({ hasPictureFailed: hasSceneFailed })
        )}
      >
        {isSceneBeingMade && (
          <>
            <SocialMediaCreatorPaintingGradient />
            <div className="absolute inset-0 flex items-center justify-center">
              <img
                alt=""
                src={renderingSceneLoadingGifSrc}
                className="size-8 object-contain select-none"
              />
            </div>
            <div className="absolute inset-x-3 bottom-3">
              <ProgressBar
                progress={renderProgressPercent ?? 0}
                color="glyph-primary-on-pic"
                aria-label={sceneLabel}
                className="relative h-3 w-full rounded-full bg-element-primary-on-pic/14 ring-1 ring-element-primary-on-pic/22 backdrop-blur-md ring-inset"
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
        {hasSceneFailed && <SocialMediaCreatorFailedPictureIcon />}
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
