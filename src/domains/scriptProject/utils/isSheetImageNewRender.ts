import { SheetImage } from "@schemas/scriptProject";

import { SHEET_IMAGE_SUCCESS_STATUS } from "./findNewestSuccessfulSheetImage";

export const isSheetImageNewRender = (
  image: Pick<SheetImage, "asset_id" | "source" | "status">,
  viewedSheetImageIds: ReadonlySet<string>
): boolean =>
  image.source === "render" &&
  image.status === SHEET_IMAGE_SUCCESS_STATUS &&
  !viewedSheetImageIds.has(image.asset_id);
