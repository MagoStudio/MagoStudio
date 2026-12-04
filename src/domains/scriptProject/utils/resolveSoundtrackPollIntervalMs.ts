import { ProjectSoundtrack } from "@schemas/scriptProject";

import { SOUNDTRACK_POLL_INTERVAL_MS } from "../constants";

export const resolveSoundtrackPollIntervalMs = (
  soundtrack: ProjectSoundtrack | undefined
): number | false => {
  const isAnyVersionComposing =
    soundtrack?.versions.some((version) => version.status === "pending") ??
    false;
  return isAnyVersionComposing ? SOUNDTRACK_POLL_INTERVAL_MS : false;
};
