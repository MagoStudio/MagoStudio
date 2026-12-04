import { ProjectSoundtrack, SoundtrackVersion } from "@schemas/scriptProject";

export const findPinnedReadySoundtrackVersion = (
  soundtrack: ProjectSoundtrack | undefined
): SoundtrackVersion | null =>
  soundtrack?.versions.find(
    (version) =>
      version.asset_id === soundtrack.pinned_asset_id &&
      version.status === "ready"
  ) ?? null;
