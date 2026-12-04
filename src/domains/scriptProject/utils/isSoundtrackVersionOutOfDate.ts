import { SoundtrackVersion } from "@schemas/scriptProject";

type Params = {
  soundtrackVersion: Pick<SoundtrackVersion, "cut_duration_s">;
  currentCutDurationSeconds: number;
};

export const isSoundtrackVersionOutOfDate = ({
  soundtrackVersion,
  currentCutDurationSeconds
}: Params): boolean =>
  soundtrackVersion.cut_duration_s !== null &&
  soundtrackVersion.cut_duration_s !== currentCutDurationSeconds;
