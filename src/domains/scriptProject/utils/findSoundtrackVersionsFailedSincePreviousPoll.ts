import { SoundtrackVersion } from "@schemas/scriptProject";

type Params = {
  previousSoundtrackVersions: SoundtrackVersion[];
  nextSoundtrackVersions: SoundtrackVersion[];
};

export const findSoundtrackVersionsFailedSincePreviousPoll = ({
  previousSoundtrackVersions,
  nextSoundtrackVersions
}: Params): SoundtrackVersion[] => {
  const previouslyComposingVersionIds = new Set(
    previousSoundtrackVersions
      .filter((version) => version.status === "pending")
      .map((version) => version.asset_id)
  );
  return nextSoundtrackVersions.filter(
    (version) =>
      version.status === "failed" &&
      previouslyComposingVersionIds.has(version.asset_id)
  );
};
