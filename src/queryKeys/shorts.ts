export const shorts = {
  all: ["shorts"] as const,
  list: () => [...shorts.all, "list"] as const,
  promptDefaults: () => [...shorts.all, "promptDefaults"] as const,
  byProjectId: (projectId: string | null | undefined) =>
    [...shorts.all, "detail", projectId] as const,
  chatByProjectId: (projectId: string | null | undefined) =>
    [...shorts.all, "chat", projectId] as const
};

export const shortVideoFile = {
  all: ["shortVideoFile"] as const,
  byVideoUrlIgnoringSignature: (videoUrl: string) =>
    [...shortVideoFile.all, videoUrl.split("?")[0]] as const
};

export const cachedShortFile = {
  all: ["cachedShortFile"] as const,
  videoDownloadByAssetId: (assetId: string) =>
    [...cachedShortFile.all, "videoDownload", assetId] as const,
  thumbnailByAssetId: (assetId: string, thumbnailAttempt: string) =>
    [...cachedShortFile.all, "thumbnail", assetId, thumbnailAttempt] as const
};
