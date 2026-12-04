import { SheetGroup } from "@schemas/scriptProject";
import { useEffect } from "react";

import { useSheetImageReview } from "./data/useSheetImageReview";
import { listSucceededSheetImageIds } from "./utils/listSucceededSheetImageIds";

export const useRecordSheetImageBaseline = (
  projectId: string,
  sheetGroups: Pick<SheetGroup, "images">[]
) => {
  const {
    isSheetImageReviewStorageReady,
    isSheetImageBaselineRecorded,
    recordSheetImageBaseline
  } = useSheetImageReview(projectId);
  const shouldRecordSheetImageBaseline =
    isSheetImageReviewStorageReady && !isSheetImageBaselineRecorded;

  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: writes the baseline to localStorage once the signed-in user has loaded, which can happen after mount
  useEffect(() => {
    if (!shouldRecordSheetImageBaseline) return;
    recordSheetImageBaseline(listSucceededSheetImageIds(sheetGroups));
  }, [shouldRecordSheetImageBaseline, sheetGroups, recordSheetImageBaseline]);
};
