import { SheetGroup } from "@schemas/scriptProject";

import { SHEET_IMAGE_SUCCESS_STATUS } from "./findNewestSuccessfulSheetImage";

export const listSucceededSheetImageIds = (
  sheetGroups: Pick<SheetGroup, "images">[]
): string[] =>
  sheetGroups
    .flatMap((group) => group.images)
    .filter((image) => image.status === SHEET_IMAGE_SUCCESS_STATUS)
    .map((image) => image.asset_id);
