import { SOUNDTRACK_GAIN_STEP_DB } from "@domains/scriptProject/constants";
import { cn } from "@utils";
import { Slider, SliderThumb, SliderTrack } from "react-aria-components/Slider";
import { useTranslation } from "react-i18next";

type Props = {
  chosenGainDb: number;
  minGainDb: number;
  maxGainDb: number;
  onGainChange: (gainDb: number) => void;
};

const gainLineHandleClassName =
  "absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full border-2 border-element-primary bg-glyph-primary";

export const SoundtrackClipGainLine: React.FC<Props> = ({
  chosenGainDb,
  minGainDb,
  maxGainDb,
  onGainChange
}) => {
  const { t } = useTranslation();

  return (
    <div
      className="pointer-events-none relative h-full min-w-0 flex-1"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <Slider
        orientation="vertical"
        minValue={minGainDb}
        maxValue={maxGainDb}
        step={SOUNDTRACK_GAIN_STEP_DB}
        value={chosenGainDb}
        onChange={onGainChange}
        aria-label={t("script_project.post_download.volume.label")}
        className="absolute inset-0"
        data-testid="cut-timeline-soundtrack-gain-line"
      >
        <div className="absolute inset-x-0 top-1.5 bottom-1.5">
          <SliderTrack className="size-full">
            <SliderThumb
              className="group/gain-line pointer-events-auto left-1/2 h-3 w-full cursor-ns-resize opacity-50 outline-hidden transition-opacity data-[dragging]:opacity-100 data-[focus-visible]:opacity-100 data-[hovered]:opacity-100"
              data-testid="cut-timeline-soundtrack-gain-line-thumb"
            >
              <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-glyph-primary group-data-[focus-visible]/gain-line:h-0.5" />
              <span className={cn(gainLineHandleClassName, "left-0")} />
              <span className={cn(gainLineHandleClassName, "right-0")} />
            </SliderThumb>
          </SliderTrack>
        </div>
      </Slider>
    </div>
  );
};
