type SheetImageFrame = {
  isPinned: boolean;
  isProjectOutputLandscape: boolean;
  doesSheetGroupFollowProjectFormat: boolean;
  isWideEnvironmentVersion: boolean;
};

export const resolveSheetImageFrameAspectClassName = ({
  isPinned,
  isProjectOutputLandscape,
  doesSheetGroupFollowProjectFormat,
  isWideEnvironmentVersion
}: SheetImageFrame): string => {
  if (isWideEnvironmentVersion) return "aspect-[5/2]";
  if (isProjectOutputLandscape)
    return doesSheetGroupFollowProjectFormat ? "aspect-video" : "aspect-[4/3]";
  if (isPinned) return "aspect-square";
  return doesSheetGroupFollowProjectFormat ? "aspect-[5/8]" : "aspect-[3/4]";
};
