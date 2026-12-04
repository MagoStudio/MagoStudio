import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useShotMaxFrames } from "@domains/shot/useShotMaxFrames";
import { useFilteredAndSortedTracks } from "@domains/track/useFilteredAndSortedTracks";
import { getTrackAssetData } from "@domains/track/utils/getTrackAssetData";
import { getTrackDuration } from "@domains/track/utils/getTrackDuration";
import { useFpsForShot } from "@domains/videoPlayer/useFpsForShot";
import { trackingWithProjectId } from "@hooks/tracking/trackingUtils";
import { currentVideoFrameAtom, isPlayingAtom } from "@store/atoms";
import { cn } from "@utils";
import { useAtomValue, useSetAtom } from "jotai";

import { useTimelineTrackWidthPx } from "../../hooks/useTimelineTrackWidthPx";

import { NotchTickRenderer } from "./NotchTickRenderer";
import {
  generateRulerTicks,
  getRulerUnitMode,
  type RulerTick
} from "./rulerTicks";

const DEFAULT_TIMELINE_FRAMES = 200;
const DEFAULT_FPS = 24;
const NO_RULER_TICKS: RulerTick[] = [];

type Props = {
  disabled?: boolean;
  height: number;
};

const dotTickHeight = 16;
const notchHeight = 10;

export const Ruler: React.FC<Props> = ({ disabled, height }) => {
  const selectedProjectId = useSelectedProjectId();

  const isPlaying = useAtomValue(isPlayingAtom);
  const setCurrentVideoFrame = useSetAtom(currentVideoFrameAtom);

  const shotMaxFrames = useShotMaxFrames();
  const timelineTrackWidthPx = useTimelineTrackWidthPx();
  const {
    data: tracksData,
    isLoading,
    isFetching
  } = useFilteredAndSortedTracks();
  const { fps: fallbackShotFps } = useFpsForShot();

  const effectiveTimelineMaxFrames = disabled
    ? DEFAULT_TIMELINE_FRAMES
    : shotMaxFrames;

  const frameCount = effectiveTimelineMaxFrames + 1;
  const isShotWithoutImageTrack = !tracksData?.videoTrack;
  const timelineDurationFrames = isShotWithoutImageTrack
    ? shotMaxFrames || undefined
    : getTrackDuration(tracksData?.videoTrack);
  const isTimelineDurationLoading =
    Boolean(isLoading) ||
    Boolean(isFetching) ||
    timelineDurationFrames === undefined ||
    timelineDurationFrames === null;

  const assetFps = getTrackAssetData(tracksData?.videoTrack)?.fps;
  const rulerFps = assetFps ?? fallbackShotFps ?? DEFAULT_FPS;

  const mode = getRulerUnitMode({ durationFrames: frameCount, fps: rulerFps });
  // Frame labels denote frame starts. Seconds include the final time boundary.
  const rulerFrames =
    mode === "frames" ? effectiveTimelineMaxFrames : frameCount;
  const notchesAndTicks = isTimelineDurationLoading
    ? NO_RULER_TICKS
    : generateRulerTicks({
        durationFrames: rulerFrames,
        fps: rulerFps,
        widthPx: (rulerFrames / frameCount) * timelineTrackWidthPx,
        mode
      });

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (isPlaying) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const clickX = event.clientX - rect.left;

    const framePerPixel = frameCount / rect.width;
    const clickedFrame = Math.round(clickX * framePerPixel);

    const frame = Math.max(
      0,
      Math.min(clickedFrame, effectiveTimelineMaxFrames)
    );

    setCurrentVideoFrame(frame);

    trackingWithProjectId.timelineActions.timelineRuler(
      frame,
      selectedProjectId
    );
  };

  return (
    <div
      className={cn(
        "relative overflow-visible text-glyph-tertiary",
        disabled && "pointer-events-none"
      )}
      style={{ height, width: timelineTrackWidthPx }}
      data-testid="shot-timeline-ruler"
      onClick={handleClick}
    >
      <svg
        width={timelineTrackWidthPx}
        height={height}
        className="absolute bottom-0 left-0 w-full pointer-events-none overflow-visible"
      >
        <NotchTickRenderer
          rulerHeight={height}
          dotTickHeight={dotTickHeight}
          notchesAndTicks={notchesAndTicks}
          notchHeight={notchHeight}
        />
      </svg>
    </div>
  );
};
