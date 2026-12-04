import { ScriptProjectResolutionId } from "../constants";

import { buildOutputSize, matchOutputSize } from "./buildOutputSize";
import { findNearestSelectableResolutionId } from "./findNearestSelectableResolutionId";

export const resolveShotOutputSize = (
  storedSize: [number, number],
  selectableResolutionIds: [
    ScriptProjectResolutionId,
    ...ScriptProjectResolutionId[]
  ]
): [number, number] => {
  const { aspectRatioId, resolutionId } = matchOutputSize(storedSize);
  return buildOutputSize(
    aspectRatioId,
    findNearestSelectableResolutionId({
      resolutionId,
      selectableResolutionIds
    })
  );
};
