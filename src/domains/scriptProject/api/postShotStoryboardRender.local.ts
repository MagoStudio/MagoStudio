import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi } from "@/platform/localDesktop";

import {
  SHEET_IMAGE_EDIT_MODEL_BY_RENDER_MODEL,
  type SheetRenderModel
} from "../constants";
import { buildStoryboardSheetToken } from "../utils/buildStoryboardSheetToken";

import { postSceneStoryboardGenerate } from "./postSceneStoryboardGenerate";

export type RenderShotStoryboardRequest = {
  projectId?: string;
  sheetsTimelineId: string;
  shotTimelineId: string;
  renderModel?: SheetRenderModel;
  prompt: string;
  inputImageAssetIds: string[];
};
export const postShotStoryboardRender = async (
  request: RenderShotStoryboardRequest
): Promise<void> => {
  const localProject = request.projectId
    ? await getLocalDesktopApi().projects.get(request.projectId)
    : null;
  if (localProject && localProject.origin !== "cloud") {
    await postSceneStoryboardGenerate({
      projectId: localProject.id,
      sceneTimelineId: request.shotTimelineId,
      renderModel: request.renderModel
    });
    return;
  }
  const model = request.renderModel ?? "gpt_image_2_5_azure_t2i";
  const [source, ...references] = request.inputImageAssetIds;
  await backendApiClient.post(
    "/assets/img2img/render",
    {
      timeline_id: request.sheetsTimelineId,
      sheet_token: buildStoryboardSheetToken(request.shotTimelineId),
      sheet_name: "Storyboard",
      img_file_type: "png",
      render_model: source
        ? SHEET_IMAGE_EDIT_MODEL_BY_RENDER_MODEL[model]
        : model,
      render_mode: "credits",
      spec: {},
      ...(source ? { source_asset: source, frame: 0 } : {}),
      settings: {
        prompt: request.prompt,
        width: 1536,
        height: 864,
        ...(source
          ? { input_image_id: source, reference_images: references }
          : {})
      }
    },
    { shouldFailWhenOffline: true }
  );
};
