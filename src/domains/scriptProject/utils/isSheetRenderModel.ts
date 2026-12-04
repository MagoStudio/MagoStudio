import { resolveLegacyImageModel } from "@domains/renders/utils/resolveLegacyImageModel";

import {
  isSheetRenderModel,
  type SheetRenderModel
} from "../../../../desktop/shared/sheetRenderModels";

export { isSheetRenderModel };

/** A stored sheet model, with retired models read as their replacement; `undefined` when the
 * value names no sheet model. */
export const readStoredSheetRenderModel = (
  value: unknown
): SheetRenderModel | undefined => {
  const resolved = resolveLegacyImageModel(value);
  return isSheetRenderModel(resolved) ? resolved : undefined;
};
