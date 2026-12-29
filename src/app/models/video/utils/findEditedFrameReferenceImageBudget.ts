import { VideoModelDefinition } from "@models/video/types";

import { flattenSettingsGroups } from "./flattenSettingsGroups";

export const findEditedFrameReferenceImageBudget = (
  model: VideoModelDefinition
): number | undefined =>
  flattenSettingsGroups(model)
    .flatMap((section) => section.settings)
    .find((setting) => setting.ui === "MultiImageUploaderWithModifyFrameButton")
    ?.specificConfig?.maxImageSlots;
