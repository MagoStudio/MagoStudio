import { sanitizeDownloadFilename } from "@hooks/files/utils/sanitizeDownloadFilename";

const MAX_PROJECT_NAME_BYTES = 180;
const UNNAMED_PROJECT_FILENAME = "cut";

export const buildCutWithSoundtrackFileName = (
  projectName: string | null | undefined
): string => {
  const safeProjectName = sanitizeDownloadFilename(projectName ?? "", {
    maxBytes: MAX_PROJECT_NAME_BYTES
  }).trim();

  return `${safeProjectName || UNNAMED_PROJECT_FILENAME} - with soundtrack.mp4`;
};
