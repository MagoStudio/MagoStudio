import {
  SHEET_RESOLUTION_BY_FIXED_SIZE_RENDER_MODEL,
  SheetRenderModel,
  SheetResolution
} from "./constants";
import { useProjectOutputSize } from "./useProjectOutputSize";
import { useSaveProjectSettingsPatch } from "./useSaveProjectSettingsPatch";
import {
  buildSheetOutputSize,
  resolveSheetResolution
} from "./utils/buildSheetOutputSize";

/** Image area is independent of video resolution, while the project aspect stays shared. A model
 * that renders at one size overrides the saved resolution without changing it, so switching back
 * to another model restores the user's choice. */
export const useSheetOutputSize = (
  projectId: string | undefined,
  sheetRenderModel?: SheetRenderModel
) => {
  const { outputSize } = useProjectOutputSize(projectId);

  const { project, saveProjectSettingsPatch, isSavingProjectSettings } =
    useSaveProjectSettingsPatch(projectId);
  const fixedSheetResolution = sheetRenderModel
    ? SHEET_RESOLUTION_BY_FIXED_SIZE_RENDER_MODEL[sheetRenderModel]
    : undefined;
  const sheetResolution =
    fixedSheetResolution ??
    resolveSheetResolution(project?.settings.sheet_resolution);
  return {
    sheetOutputSize: buildSheetOutputSize(outputSize, sheetResolution),
    sheetResolution,
    isSheetResolutionSelectable: fixedSheetResolution === undefined,
    setSheetResolution: (resolution: SheetResolution) =>
      saveProjectSettingsPatch({ sheet_resolution: resolution }),
    isSavingSheetResolution: isSavingProjectSettings
  };
};
