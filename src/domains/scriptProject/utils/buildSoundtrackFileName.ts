import { sanitizeDownloadFilename } from "@hooks/files/utils/sanitizeDownloadFilename";

const MAX_PROJECT_NAME_BYTES = 180;

export const buildSoundtrackFileName = (
  projectName: string | null | undefined,
  versionNumber: number
): string => {
  const safeProjectName = sanitizeDownloadFilename(projectName ?? "", {
    maxBytes: MAX_PROJECT_NAME_BYTES
  }).trim();
  const versionLabel = `soundtrack v${versionNumber}.mp3`;

  return safeProjectName
    ? `${safeProjectName} - ${versionLabel}`
    : versionLabel;
};
