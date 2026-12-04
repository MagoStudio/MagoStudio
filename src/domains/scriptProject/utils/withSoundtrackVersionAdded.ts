import { ProjectSoundtrack, SoundtrackVersion } from "@schemas/scriptProject";

export const withSoundtrackVersionAdded = (
  soundtrack: ProjectSoundtrack,
  addedVersion: SoundtrackVersion
): ProjectSoundtrack => {
  const isAlreadyListed = soundtrack.versions.some(
    (version) => version.asset_id === addedVersion.asset_id
  );
  if (isAlreadyListed) return soundtrack;

  return { ...soundtrack, versions: [...soundtrack.versions, addedVersion] };
};
