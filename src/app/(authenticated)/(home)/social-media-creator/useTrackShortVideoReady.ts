import {
  pickShortRenderChange,
  ShortRenderObservation
} from "@domains/socialMediaCreator/utils/pickShortRenderChange";
import { trackingUtils } from "@hooks/tracking/trackingUtils";
import { ShortPipelineStatus } from "@schemas/short";
import { useEffect, useRef } from "react";

type ShortRenderObservationWithStart = ShortRenderObservation & {
  videoMakingStartedAt: number | null;
};

export const useTrackShortVideoReady = ({
  shortId,
  isShortLocal,
  hasShortLoaded,
  isShortVideoBeingRendered,
  shortPipelineStatus,
  finalVideoAssetId,
  videoMakingStartedAt
}: {
  shortId: string | undefined;
  isShortLocal: boolean;
  hasShortLoaded: boolean;
  isShortVideoBeingRendered: boolean;
  shortPipelineStatus: ShortPipelineStatus | undefined;
  finalVideoAssetId: string | null;
  videoMakingStartedAt: number | null;
}) => {
  const previousObservationRef = useRef<ShortRenderObservationWithStart | null>(
    null
  );

  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: Amplitude lives outside React, and a video finishes on a backend poll, not on a user action
  useEffect(() => {
    const currentObservation: ShortRenderObservationWithStart = {
      shortId,
      hasShortLoaded,
      isShortVideoBeingRendered,
      videoMakingStartedAt
    };
    const previousObservation = previousObservationRef.current;
    previousObservationRef.current = currentObservation;
    if (previousObservation === null) return;
    const hasVideoJustFinished =
      pickShortRenderChange({ previousObservation, currentObservation }) ===
        "renderFinished" && shortPipelineStatus === "done";
    if (!hasVideoJustFinished || isShortLocal) return;
    const startedAt = previousObservation.videoMakingStartedAt;
    trackingUtils.storiesActions.videoReady({
      project_id: shortId,
      is_guest: false,
      asset_id: finalVideoAssetId,
      wait_seconds:
        startedAt === null ? null : Math.round((Date.now() - startedAt) / 1000),
      is_tab_visible: !document.hidden
    });
  }, [
    shortId,
    hasShortLoaded,
    isShortVideoBeingRendered,
    shortPipelineStatus,
    finalVideoAssetId,
    videoMakingStartedAt,
    isShortLocal
  ]);
};
