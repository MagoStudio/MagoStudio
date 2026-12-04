import { SCRIPT_PROJECT_RESOLUTIONS } from "@domains/scriptProject/constants";

const RUNMUX_RESOLUTION_WHEN_UNKNOWN = "720p";

export const findShortEdgePxOfRunmuxResolution = (
  resolution: unknown
): number => {
  const knownResolution =
    SCRIPT_PROJECT_RESOLUTIONS.find(
      (scriptProjectResolution) => scriptProjectResolution.id === resolution
    ) ??
    SCRIPT_PROJECT_RESOLUTIONS.find(
      (scriptProjectResolution) =>
        scriptProjectResolution.id === RUNMUX_RESOLUTION_WHEN_UNKNOWN
    );
  return knownResolution?.shortEdgePx ?? 0;
};
