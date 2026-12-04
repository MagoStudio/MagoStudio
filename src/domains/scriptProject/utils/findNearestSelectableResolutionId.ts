import {
  SCRIPT_PROJECT_RESOLUTIONS,
  ScriptProjectResolutionId
} from "../constants";

const findShortEdgePx = (resolutionId: ScriptProjectResolutionId): number =>
  SCRIPT_PROJECT_RESOLUTIONS.find(
    (resolution) => resolution.id === resolutionId
  )?.shortEdgePx ?? 0;

export const findNearestSelectableResolutionId = ({
  resolutionId,
  selectableResolutionIds
}: {
  resolutionId: ScriptProjectResolutionId;
  selectableResolutionIds: [
    ScriptProjectResolutionId,
    ...ScriptProjectResolutionId[]
  ];
}): ScriptProjectResolutionId => {
  const shortEdgePx = findShortEdgePx(resolutionId);
  return selectableResolutionIds.reduce((nearest, candidate) =>
    Math.abs(findShortEdgePx(candidate) - shortEdgePx) <
    Math.abs(findShortEdgePx(nearest) - shortEdgePx)
      ? candidate
      : nearest
  );
};
