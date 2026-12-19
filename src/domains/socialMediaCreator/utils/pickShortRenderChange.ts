export type ShortRenderObservation = {
  shortId: string | undefined;
  hasShortLoaded: boolean;
  isShortVideoBeingRendered: boolean;
};

export type ShortRenderChange =
  | "renderStarted"
  | "renderFinished"
  | "noRenderChange";

export const isSameShortRenderObservation = (
  first: ShortRenderObservation,
  second: ShortRenderObservation
) =>
  first.shortId === second.shortId &&
  first.hasShortLoaded === second.hasShortLoaded &&
  first.isShortVideoBeingRendered === second.isShortVideoBeingRendered;

export const pickShortRenderChange = ({
  previousObservation,
  currentObservation
}: {
  previousObservation: ShortRenderObservation;
  currentObservation: ShortRenderObservation;
}): ShortRenderChange => {
  const isSameLoadedShortInBothObservations =
    previousObservation.shortId !== undefined &&
    previousObservation.shortId === currentObservation.shortId &&
    previousObservation.hasShortLoaded &&
    currentObservation.hasShortLoaded;
  if (!isSameLoadedShortInBothObservations) return "noRenderChange";
  const wasShortVideoBeingRendered =
    previousObservation.isShortVideoBeingRendered;
  const isShortVideoBeingRendered =
    currentObservation.isShortVideoBeingRendered;
  if (!wasShortVideoBeingRendered && isShortVideoBeingRendered)
    return "renderStarted";
  if (wasShortVideoBeingRendered && !isShortVideoBeingRendered)
    return "renderFinished";
  return "noRenderChange";
};
