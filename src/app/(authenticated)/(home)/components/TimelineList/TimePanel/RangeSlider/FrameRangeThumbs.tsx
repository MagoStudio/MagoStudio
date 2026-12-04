import { useLayoutEffect, useRef } from "react";
import { SliderThumb } from "react-aria-components/Slider";

const thumbClassName =
  "absolute z-0 flex items-center justify-center h-4 w-4 top-[12px] -translate-y-1/2 cursor-grab data-[dragging]:cursor-grabbing data-[disabled]:hidden bg-[url('/assets/icons/16-technical/range-selector.svg')] bg-cover bg-center bg-no-repeat";

export const FrameRangeThumbs = ({ endFrame }: { endFrame: number }) => {
  const endInput = useRef<HTMLInputElement>(null);
  // React Aria positions the thumb at the exclusive boundary; announce the last included frame.
  useLayoutEffect(() => {
    endInput.current?.setAttribute("aria-valuetext", String(endFrame));
  }, [endFrame]);

  return (
    <>
      <SliderThumb
        data-testid="range-start-handle"
        index={0}
        className={thumbClassName}
      />
      <SliderThumb
        data-testid="range-end-handle"
        index={1}
        inputRef={endInput}
        className={thumbClassName}
      />
    </>
  );
};
