import type { useSnapWholeSecondFrameRange } from "@domains/renders/useSnapWholeSecondFrameRange";
import { trackingWithProjectId } from "@hooks/tracking/trackingUtils";
import { useLocalStorageProjectSettings } from "@hooks/userLocalStorage/useLocalStorageProjectSettings";
import { getDefaultRenderFrames } from "@models/video/types";
import { isPlayingAtom } from "@store/atoms";
import { trackRangeAtom } from "@store/atoms/trackRangeAtom";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useAtomValue, useSetAtom, useStore } from "jotai";
import { debounce } from "lodash";
import { useEffect, useMemo, useRef } from "react";

import { clampRangeToMaxLength } from "./clampRangeToMaxLength";
import { clampRangeToMinLength } from "./clampRangeToMinLength";
import { clampRangeToShotLength } from "./clampRangeToShotLength";

const SAVE_DEBOUNCE_DELAY_MS = 1000;
const DEFAULT_START_FRAME = 0;

interface UseRangeSideEffectsProps {
  snapRange: ReturnType<typeof useSnapWholeSecondFrameRange>;
  shotMaxFrames: number;
  selectedProjectId?: string;
  selectedShotId?: string;
  minRangeLength: number;
  maxRangeLength: number;
  fps: number;
}

export const useRangeSideEffects = ({
  snapRange,
  shotMaxFrames,
  selectedProjectId,
  selectedShotId,
  minRangeLength,
  maxRangeLength,
  fps
}: UseRangeSideEffectsProps) => {
  const setIsPlaying = useSetAtom(isPlayingAtom);

  const trackRange = useAtomValue(trackRangeAtom);
  const setTrackRange = useSetAtom(trackRangeAtom);
  const jotaiStore = useStore();
  const [rangeMinFr, rangeMaxFr] = trackRange;
  const { projectSettings, setProjectSettings } =
    useLocalStorageProjectSettings(selectedProjectId, selectedShotId);
  // eslint-disable-next-line no-restricted-syntax -- debounce is a stateful external function; a stable reference is required so the effect cleanup cancels the same timer it scheduled
  const saveTrackRange = useMemo(
    () =>
      debounce((trackRange: [number, number]) => {
        if (!selectedProjectId) return;
        if (!trackRange) return;

        setProjectSettings({
          rangeMin: trackRange[0],
          rangeMax: trackRange[1]
        });
        trackingWithProjectId.timelineActions.rangeSelector(
          trackRange,
          selectedProjectId
        );
      }, SAVE_DEBOUNCE_DELAY_MS),
    [selectedProjectId, setProjectSettings]
  );
  const { selectedModelAtom } = useRenderSettingsAtoms();
  const selectedModel = useAtomValue(selectedModelAtom);
  const defaultRangeMax = getDefaultRenderFrames(
    selectedModel.renderDurationLimits.defaultFrameRange,
    fps
  );

  const constrainedDefaultMax =
    shotMaxFrames > 0
      ? Math.min(defaultRangeMax, shotMaxFrames)
      : defaultRangeMax;

  const savedMinFr = Number(projectSettings?.rangeMin ?? DEFAULT_START_FRAME);
  const savedMaxFr = Number(projectSettings?.rangeMax ?? constrainedDefaultMax);

  const hasInitialised = useRef(false);
  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: seeds the shared trackRangeAtom from localStorage once, before any user interaction exists to hang this off
  useEffect(() => {
    if (hasInitialised.current) return;
    const isInitialisation = trackRange[0] === 0 && trackRange[1] === 0;
    if (isInitialisation) {
      hasInitialised.current = true;
      setTrackRange([savedMinFr, savedMaxFr]);
    }
  }, [savedMinFr, savedMaxFr, setTrackRange, trackRange]);

  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: re-seeds the shared trackRangeAtom when the project or its stored range changes
  useEffect(() => {
    if (!selectedProjectId) return;
    setTrackRange([savedMinFr, savedMaxFr]);
  }, [selectedProjectId, savedMinFr, savedMaxFr, setTrackRange]);

  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: debounced localStorage write plus analytics, with cleanup that cancels the pending timer
  useEffect(() => {
    if (rangeMinFr === 0 && rangeMaxFr === 0) return;
    saveTrackRange(trackRange);
    setIsPlaying(false);

    return () => {
      saveTrackRange.cancel();
    };
  }, [trackRange, saveTrackRange, setIsPlaying, rangeMinFr, rangeMaxFr]);

  const bounds = { rangeMin: rangeMinFr, rangeMax: rangeMaxFr, shotMaxFrames };
  const clampedRange = snapRange
    ? shotMaxFrames > 0 && (rangeMinFr !== 0 || rangeMaxFr !== 0)
      ? snapRange(trackRange)
      : undefined
    : (clampRangeToShotLength(bounds) ??
      clampRangeToMaxLength({ ...bounds, maxRangeLength }) ??
      clampRangeToMinLength({ ...bounds, minRangeLength }));
  const nextMin = clampedRange?.[0] ?? rangeMinFr;
  const nextMax = clampedRange?.[1] ?? rangeMaxFr;

  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: reconcile the shared range when its model limits or Input Track change
  useEffect(() => {
    if (
      !selectedProjectId ||
      (nextMin === rangeMinFr && nextMax === rangeMaxFr)
    )
      return;
    const wasTrackRangeReplacedSinceRender =
      jotaiStore.get(trackRangeAtom) !== trackRange;
    if (wasTrackRangeReplacedSinceRender) return;
    const range: [number, number] = [nextMin, nextMax];
    setTrackRange(range);
    trackingWithProjectId.timelineActions.rangeSelector(
      range,
      selectedProjectId
    );
  }, [
    nextMin,
    nextMax,
    rangeMinFr,
    rangeMaxFr,
    selectedProjectId,
    setTrackRange,
    jotaiStore,
    trackRange
  ]);
};
