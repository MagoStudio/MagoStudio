import { Input } from "@components/Input";
import { Text } from "@components/Text";
import { useIsUnlimitedModeActive } from "@domains/payment/useIsUnlimitedModeActive";
import { usePlanMaxFrameRange } from "@domains/payment/usePlanMaxFrameRange";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useRenderDurationLimits } from "@domains/renders/useRenderDurationLimits";
import { useSnapWholeSecondFrameRange } from "@domains/renders/useSnapWholeSecondFrameRange";
import { toRangeLength } from "@domains/renders/utils/frameDurationLimits";
import { useShotMaxFrames } from "@domains/shot/useShotMaxFrames";
import { useFpsForShot } from "@domains/videoPlayer/useFpsForShot";
import { useSeekShotTimelineToFrame } from "@domains/videoPlayer/useSeekShotTimelineToFrame";
import { trackingWithProjectId } from "@hooks/tracking/trackingUtils";
import { invalidRangeAtom, trackRangeAtom } from "@store/atoms/trackRangeAtom";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useAtomValue, useSetAtom } from "jotai";
import { useCallback } from "react";
import { useForm, Controller } from "react-hook-form";

import { isRangeValid } from "../../TimePanel/RangeSlider/helpers/isRangeValid";

import { validateRange } from "./validateRange";

interface Props {
  disabled?: boolean;
}

interface FormValues {
  rangeMin: string;
  rangeMax: string;
}

export const RangeInput: React.FC<Props> = ({ disabled }) => {
  const trackRange = useAtomValue(trackRangeAtom);
  const setTrackRange = useSetAtom(trackRangeAtom);
  const setInvalidRange = useSetAtom(invalidRangeAtom);

  const { isUnlimitedModeActive } = useIsUnlimitedModeActive();
  const shotMaxFrames = useShotMaxFrames();

  const { stopShotTimelinePlayback } = useSeekShotTimelineToFrame();

  const selectedProjectId = useSelectedProjectId();
  const planMaxFrameRange = usePlanMaxFrameRange();
  const { renderSettingsValuesAtom, selectedModelAtom } =
    useRenderSettingsAtoms();
  const values = useAtomValue(renderSettingsValuesAtom);
  const selectedModel = useAtomValue(selectedModelAtom);
  const { fps } = useFpsForShot();

  const durationLimits = useRenderDurationLimits();
  const { minFrames, maxFrames } = durationLimits;
  const snapRange = useSnapWholeSecondFrameRange(durationLimits);

  const isInterpolationEnabled = !!values?.enable_interpolation;
  const minRangeLength = toRangeLength(minFrames);

  const currentRangeMin = trackRange[0];
  const currentRangeMax = trackRange[1];

  const { control, getValues, setValue } = useForm<FormValues>({
    defaultValues: {
      rangeMin: currentRangeMin.toString(),
      rangeMax: currentRangeMax.toString()
    },
    values: {
      rangeMin: currentRangeMin.toString(),
      rangeMax: currentRangeMax.toString()
    }
  });

  const onRangeChange = useCallback(
    ({ newInputValue, isMin }: { newInputValue: number; isMin: boolean }) => {
      if (!selectedProjectId) return;

      const attemptedRange: [number, number] = isMin
        ? [newInputValue, currentRangeMax]
        : [currentRangeMin, newInputValue];

      const isAttemptedRangeValid = isRangeValid({
        range: attemptedRange,
        shotMaxFrames,
        minFrames: Math.max(minFrames - 1, 0),
        maxFrames: Math.max(maxFrames - 1, 0)
      });

      if (!isAttemptedRangeValid) {
        setInvalidRange(attemptedRange);
      } else {
        setInvalidRange(undefined);
      }

      const validated = validateRange({
        currentMin: currentRangeMin,
        currentMax: currentRangeMax,
        newValue: newInputValue,
        isNewValueMin: isMin,
        shotMaxFrames,
        isInterpolationEnabled,
        selectedModel,
        planMaxFrameRange,
        isRelaxedEnabled: isUnlimitedModeActive,
        fps
      });

      const [newMin, newMax] = snapRange
        ? snapRange(attemptedRange, isMin ? "start" : "end")
        : [validated.newMin, validated.newMax];
      setValue("rangeMin", newMin.toString());
      setValue("rangeMax", newMax.toString());

      setTrackRange([newMin, newMax]);
    },
    [
      currentRangeMin,
      currentRangeMax,
      selectedProjectId,
      shotMaxFrames,
      setValue,
      setTrackRange,
      setInvalidRange,
      isInterpolationEnabled,
      selectedModel,
      planMaxFrameRange,
      isUnlimitedModeActive,
      fps,
      minFrames,
      snapRange,
      maxFrames
    ]
  );

  const parseInputValue = useCallback((value: string) => {
    if (value.trim() === "") {
      return 0;
    }

    const parsedValue = parseInt(value, 10);
    return Number.isNaN(parsedValue) ? 0 : parsedValue;
  }, []);

  const stepField = (isMin: boolean, direction: number) => {
    if (disabled) return;
    const step = snapRange ? Math.round(fps) : 1;
    const current = parseInputValue(getValues(isMin ? "rangeMin" : "rangeMax"));
    onRangeChange({ newInputValue: current + direction * step, isMin });
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
    isMin: boolean
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (
      snapRange &&
      (event.key === "ArrowUp" || event.key === "ArrowDown")
    ) {
      event.preventDefault();
      stepField(isMin, event.key === "ArrowUp" ? 1 : -1);
    }
  };

  return (
    <div className="flex items-center justify-start grow">
      <div className="relative grow min-w-20 max-w-32 shrink-0">
        <Controller
          name="rangeMin"
          control={control}
          render={({ field }) => (
            <Input
              {...field}
              id="range-input-min"
              disabled={disabled}
              endCaption="f"
              max={shotMaxFrames - minRangeLength}
              min={0}
              onKeyDown={(e) => handleKeyDown(e, true)}
              onFocus={() => {
                stopShotTimelinePlayback();
                trackingWithProjectId.timelineActions.frameRange(
                  "min",
                  selectedProjectId,
                  parseInt(getValues("rangeMin"), 10)
                );
              }}
              onBlur={(e) => {
                const newInputValue = parseInputValue(e.target.value);
                onRangeChange({ newInputValue, isMin: true });
              }}
              onWheel={(e) => stepField(true, e.deltaY > 0 ? -1 : 1)}
              type="number"
              aria-label="Frame Range Input Min"
              preserveEmptyWhileFocused
              selectAllTextOnFocus
            />
          )}
        />
      </div>

      <div className="mx-1">
        <Text color="glyph-secondary" component="span">
          —
        </Text>
      </div>

      <div className="relative grow min-w-20 max-w-32 shrink-0">
        <Controller
          name="rangeMax"
          control={control}
          render={({ field }) => (
            <Input
              {...field}
              id="range-input-max"
              disabled={disabled}
              endCaption="f"
              max={shotMaxFrames}
              min={minRangeLength}
              onKeyDown={(e) => handleKeyDown(e, false)}
              onFocus={() => {
                stopShotTimelinePlayback();
                trackingWithProjectId.timelineActions.frameRange(
                  "max",
                  selectedProjectId,
                  parseInt(getValues("rangeMax"), 10)
                );
              }}
              onBlur={(e) => {
                const newInputValue = parseInputValue(e.target.value);
                onRangeChange({ newInputValue, isMin: false });
              }}
              onWheel={(e) => stepField(false, e.deltaY > 0 ? -1 : 1)}
              type="number"
              aria-label="Frame Range Input Max"
              preserveEmptyWhileFocused
              selectAllTextOnFocus
            />
          )}
        />
      </div>
    </div>
  );
};
