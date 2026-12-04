import { AssetDownloadIndicator } from "@components/AssetDownloadIndicator";
import { useResolvedQueueStatus } from "@domains/queue/useResolvedQueueStatus";
import type { InputTrackFrameBounds } from "@domains/renders/types";
import { useShotMaxFrames } from "@domains/shot/useShotMaxFrames";
import { useTimelineTrackWidthPx } from "@home/components/TimelineList/hooks/useTimelineTrackWidthPx";
import { useMediaBunnyFilmstrip } from "@hooks/preview/useMediaBunnyFilmstrip";
import { AssetStatus } from "@schemas/asset";
import { Clip } from "@schemas/clip";
import { getClipPositionAndSize, cn } from "@utils";
import React from "react";
import { useIntersectionObserver } from "usehooks-ts";

import { ClipSkeleton } from "../ClipSkeleton";

type Props = {
  clip: Clip;
  bounds: InputTrackFrameBounds;
  isUploadedVideoInputTrack: boolean;
  isRender: boolean;
  selected: boolean;
  trackId: string;
};

export const ClipPreview: React.FC<Props> = React.memo(
  ({
    clip,
    bounds,
    isUploadedVideoInputTrack,
    isRender,
    selected,
    trackId
  }) => {
    const shotMaxFrames = useShotMaxFrames();
    const timelineTrackWidthPx = useTimelineTrackWidthPx();

    const { status: resolvedStatus } = useResolvedQueueStatus({
      trackId,
      assetStatus: clip.asset.data?.queue_status
    });

    const status = isRender ? resolvedStatus : clip.asset.data?.queue_status;

    const { ref, isIntersecting: rawIsIntersecting } = useIntersectionObserver({
      rootMargin: "100px"
    });

    const isIntersecting = rawIsIntersecting;

    const { clipWidth, clipOffset } = getClipPositionAndSize(
      bounds.firstFrame,
      bounds.endFrameExclusive - bounds.firstFrame - 1,
      shotMaxFrames,
      timelineTrackWidthPx
    );

    const TRACK_BORDER_WIDTH = 20;
    const filmstripWidth = Math.max(
      0,
      Math.ceil(clipWidth) - TRACK_BORDER_WIDTH
    );

    const { data: filmstripUrl, isLoading: isFilmstripLoading } =
      useMediaBunnyFilmstrip({
        trackId,
        assetId: clip.asset_id,
        fps: clip.asset.data?.fps,
        width: filmstripWidth,
        enabled: isIntersecting
      });

    const imagePreviewUrl = filmstripUrl;

    const shouldDisplaySkeleton =
      (status && status !== AssetStatus.FINISHED) ||
      isFilmstripLoading ||
      !imagePreviewUrl;

    const isDisabled =
      clip?.asset?.data?.queue_status === AssetStatus.PENDING &&
      !clip.asset?.id;

    return (
      <div
        ref={ref}
        className={cn(
          "relative overflow-hidden h-track-content rounded border-2 bg-code-100 select-none pointer-events-none",
          "before:content-[''] before:absolute before:z-[5] before:top-0 before:left-0 before:h-track-content",
          "after:content-[''] after:absolute after:z-[5] after:top-0 after:right-0 after:h-track-content",
          isDisabled && "opacity-50",
          selected &&
            "border-element-primary-on-pic bg-element-primary-on-pic before:bg-element-primary-on-pic after:bg-element-primary-on-pic",
          !selected &&
            "border-code-100 hover:border-code-100 before:bg-code-100 after:bg-code-100",
          isUploadedVideoInputTrack &&
            "border-code-200 bg-code-200 hover:border-code-200 before:bg-code-200 after:bg-code-200"
        )}
        style={{ marginLeft: `${clipOffset}px`, width: clipWidth }}
        data-disabled={isDisabled}
        {...(isRender && {
          "data-onboarding-id": "pf-clip-preview"
        })}
        {...(isUploadedVideoInputTrack && {
          "data-onboarding-id": "pf-source-video-clip"
        })}
        aria-label={`track ${trackId} clip preview`}
      >
        {shouldDisplaySkeleton ? (
          <ClipSkeleton isAnimated={status === AssetStatus.INPROGRESS} />
        ) : (
          <img
            id={clip.id}
            alt=""
            className="absolute left-0 h-full w-full object-cover object-left border border-element-primary rounded-sm bg-surface-primary"
            src={imagePreviewUrl}
          />
        )}
        {isIntersecting && <AssetDownloadIndicator assetId={clip.asset_id} />}
      </div>
    );
  }
);

ClipPreview.displayName = "ClipPreview";
