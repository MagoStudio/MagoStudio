import { SoundtrackVersion } from "@schemas/scriptProject";

import { isSoundtrackVersionOutOfDate } from "./isSoundtrackVersionOutOfDate";

export type SoundtrackLaneState =
  | "disabled"
  | "empty"
  | "musicOff"
  | "generating"
  | "ready"
  | "outOfDate";

type Params = {
  isSoundtrackGenerating: boolean;
  pinnedSoundtrackVersion: SoundtrackVersion | null;
  hasReadySoundtrackVersion: boolean;
  currentCutDurationSeconds: number;
  visibleShotCount: number;
};

export const resolveSoundtrackLaneState = ({
  isSoundtrackGenerating,
  pinnedSoundtrackVersion,
  hasReadySoundtrackVersion,
  currentCutDurationSeconds,
  visibleShotCount
}: Params): SoundtrackLaneState => {
  if (isSoundtrackGenerating) return "generating";
  if (pinnedSoundtrackVersion) {
    return isSoundtrackVersionOutOfDate({
      soundtrackVersion: pinnedSoundtrackVersion,
      currentCutDurationSeconds
    })
      ? "outOfDate"
      : "ready";
  }
  if (visibleShotCount === 0) return "disabled";
  if (hasReadySoundtrackVersion) return "musicOff";
  return "empty";
};
