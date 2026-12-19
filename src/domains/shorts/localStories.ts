import {
  LOCAL_SHEET_RENDER_MODEL,
  type LocalSheetRenderModel
} from "@domains/scriptProject/constants";

import { isCloudAccountActive } from "@/platform/cloudAccount";
import { getLocalDesktopApi, isLocalApp } from "@/platform/localDesktop";

import { FREE_STORY_IMAGE_MODEL } from "../../../desktop/shared/sheetRenderModels";

export async function isLocalStory(projectId: string) {
  if (!isLocalApp) return false;
  const project = await getLocalDesktopApi().projects.get(projectId);
  if (!project && !isCloudAccountActive())
    throw new Error("Story not found in the local library");
  return project?.origin === "local";
}
export { localStoryPrompts } from "../../../desktop/shared/storyPrompts.generated";
export { FREE_STORY_IMAGE_MODEL };
export function resolveStoryImages(
  installed: readonly LocalSheetRenderModel[],
  signedIn: boolean,
  selected?: string
) {
  const local = installed.includes(LOCAL_SHEET_RENDER_MODEL)
    ? LOCAL_SHEET_RENDER_MODEL
    : installed[0];
  const model =
    selected === FREE_STORY_IMAGE_MODEL
      ? signedIn
        ? FREE_STORY_IMAGE_MODEL
        : undefined
      : selected
        ? installed.find((m) => m === selected)
        : local;
  return {
    model,
    local,
    offerSetup: !installed.includes(LOCAL_SHEET_RENDER_MODEL) || !model
  };
}
