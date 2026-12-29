import type { LibraryIssue } from "../shared/contracts";

const findMissingFilePath = (error: unknown): string | undefined => {
  if (!(error instanceof Error)) return undefined;
  const { code, path } = error as NodeJS.ErrnoException;
  return code === "ENOENT" ? path : undefined;
};

export const buildUnavailableMediaIssue = (
  mediaUrl: string,
  error: unknown
): LibraryIssue => {
  const missingFilePath = findMissingFilePath(error);
  const issue = { id: `media:${mediaUrl}`, kind: "asset" } as const;
  if (missingFilePath)
    return {
      ...issue,
      missingFilePath,
      message: `File not found. It was probably moved or deleted: ${missingFilePath}`
    };
  return {
    ...issue,
    message: `Media unavailable: ${mediaUrl}. ${error instanceof Error ? error.message : String(error)}`
  };
};
