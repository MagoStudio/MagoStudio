import { refreshProjectAfterCloudRender } from "@domains/cloud/refreshProjectAfterCloudRender";
import { isLocalSheetRenderModel } from "@domains/scriptProject/constants";
import { isCloudProject } from "@domains/shot/utils/isCloudProject";

import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi, isLocalApp } from "@/platform/localDesktop";

import { ImageProjectRenderPayload } from "../utils/buildImageProjectRenderPayload";

import { submitLocalCloudImageProjectRender } from "./localCloudImageProjectRenders";

const MAX_RENDER_NAME_LENGTH = 80;

export const postImageProjectRender = async (
  projectId: string | undefined,
  payload: ImageProjectRenderPayload,
  startAnother = false
): Promise<void> => {
  if (!projectId) throw new Error("Image project is unavailable");
  if (isLocalApp && !(await isCloudProject(projectId))) {
    const desktop = getLocalDesktopApi();
    const name = payload.settings.prompt
      .trim()
      .slice(0, MAX_RENDER_NAME_LENGTH);
    if (isLocalSheetRenderModel(payload.render_model)) {
      await desktop.imageRenders.submit({
        projectId,
        shotId: payload.timeline_id,
        sourceAssetId: payload.source_asset,
        frame: 0,
        name,
        model: payload.render_model,
        referenceImageIds: payload.settings.reference_images ?? [],
        settings: payload.settings
      });
      return;
    }

    return submitLocalCloudImageProjectRender(
      projectId,
      payload,
      name,
      startAnother
    );
  }
  await backendApiClient.post("/assets/img2img/render", payload, {
    shouldFailWhenOffline: true
  });
  if (isLocalApp) await refreshProjectAfterCloudRender(projectId);
};
