import { SheetImage } from "@schemas/scriptProject";

import { useSheetImageReview } from "./data/useSheetImageReview";
import { isSheetImageNewRender } from "./utils/isSheetImageNewRender";

export const useSheetImageNewTags = (projectId: string | undefined) => {
  const {
    viewedSheetImageIds,
    isSheetImageBaselineRecorded,
    markSheetImageViewed
  } = useSheetImageReview(projectId);

  return {
    isNewTagShownOnSheetImage: (
      image: Pick<SheetImage, "asset_id" | "source" | "status">
    ) =>
      isSheetImageBaselineRecorded &&
      isSheetImageNewRender(image, viewedSheetImageIds),
    markSheetImageViewed
  };
};
