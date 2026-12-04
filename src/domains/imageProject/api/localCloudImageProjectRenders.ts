import { backendCloudApi } from "@domains/cloud/backendCloudApi";
import { ensureCloudMirrorOfLocalProject } from "@domains/cloud/ensureCloudMirrorOfLocalProject";
import { mirrorImg2ImgSettings } from "@domains/cloud/mirrorImg2ImgSettings";
import {
  type CloudApi,
  ensureCloudImageAsset
} from "@domains/cloud/mirrorService";
import { HttpStatusCode, isAxiosError } from "axios";
import { z } from "zod";

import { getLocalDesktopApi } from "@/platform/localDesktop";

import { ImageProjectRenderPayload } from "../utils/buildImageProjectRenderPayload";

const SUBMISSION_LINK_KIND = "image-render-submission";

const renderClipSchema = z.object({
  id: z.string().min(1),
  asset: z.object({ id: z.string().min(1) })
});
const cloudClipAssetReferenceSchema = z.object({
  id: z.string().min(1),
  asset_id: z.string().min(1)
});
const renderLayerSchema = z.object({ clips: z.array(z.unknown()) });
const cloudTimelineSchema = z.object({ layers: z.array(z.unknown()) });

const pendingRenderSchema = z.object({
  timelineId: z.string(),
  shotId: z.string(),
  sourceAssetId: z.string().optional(),
  frame: z.number(),
  name: z.string(),
  model: z.string(),
  settings: z.record(z.string(), z.unknown()),
  clip: renderClipSchema.optional()
});
type PendingRender = z.infer<typeof pendingRenderSchema>;

const pendingRenderListSchema = z.object({
  pending: z.array(pendingRenderSchema)
});

export class PendingCloudImageRenderError extends Error {}

const projectOperations = new Map<string, Promise<unknown>>();

const runInProjectOrder = async <T>(
  projectId: string,
  operation: () => Promise<T>
): Promise<T> => {
  const previous = projectOperations.get(projectId) ?? Promise.resolve();
  const current = previous.then(operation, operation);
  projectOperations.set(projectId, current);
  try {
    return await current;
  } finally {
    if (projectOperations.get(projectId) === current)
      projectOperations.delete(projectId);
  }
};

const readPending = async (projectId: string) => {
  const link = await getLocalDesktopApi().cloud.links.get(
    SUBMISSION_LINK_KIND,
    projectId
  );
  return link
    ? {
        cloudProjectId: link.cloudId,
        ...pendingRenderListSchema.parse(link.data)
      }
    : undefined;
};

const savePending = (
  projectId: string,
  cloudProjectId: string,
  pending: PendingRender[]
) =>
  getLocalDesktopApi().cloud.links.put({
    kind: SUBMISSION_LINK_KIND,
    localId: projectId,
    cloudId: cloudProjectId,
    data: { pending }
  });

const readClip = (layer: unknown) => {
  const parsed = renderLayerSchema.safeParse(layer);
  if (!parsed.success) return undefined;
  for (const candidate of parsed.data.clips.toReversed()) {
    const clip = renderClipSchema.safeParse(candidate);
    if (clip.success) return clip.data;
    const reference = cloudClipAssetReferenceSchema.safeParse(candidate);
    if (reference.success)
      return { id: reference.data.id, asset: { id: reference.data.asset_id } };
  }
  return undefined;
};

const registerClip = (
  projectId: string,
  { timelineId: _timelineId, clip: _clip, ...render }: PendingRender,
  clip: z.infer<typeof renderClipSchema>
) =>
  getLocalDesktopApi().cloud.renders.registerImage({
    ...render,
    projectId,
    cloudClipId: clip.id,
    cloudAssetId: clip.asset.id
  });

const recoverPending = async (api: CloudApi, projectId: string) => {
  const saved = await readPending(projectId);
  const remaining: PendingRender[] = [];
  let recovered = 0;
  let foundNewClip = false;
  for (const render of saved?.pending ?? []) {
    let clip = render.clip;
    try {
      if (!clip) {
        const timeline = cloudTimelineSchema.parse(
          await api.get(`/timeline/${render.timelineId}`)
        );
        clip = timeline.layers
          .map(readClip)
          .find((candidate) => candidate !== undefined);
        if (clip) foundNewClip = true;
      }
      if (!clip) {
        remaining.push(render);
        continue;
      }
      await registerClip(projectId, render, clip);
      recovered += 1;
    } catch (error) {
      console.warn("Could not recover a cloud Image project render", error);
      remaining.push(clip ? { ...render, clip } : render);
    }
  }
  if (saved && (recovered || foundNewClip))
    await savePending(projectId, saved.cloudProjectId, remaining);
  return { recovered, remaining };
};

export const recoverLocalCloudImageProjectRenders = (projectId: string) =>
  runInProjectOrder(projectId, () =>
    recoverPending(backendCloudApi(), projectId)
  );

export const submitLocalCloudImageProjectRender = (
  projectId: string,
  payload: ImageProjectRenderPayload,
  name: string,
  startAnother: boolean
) =>
  runInProjectOrder(projectId, async () => {
    const api = backendCloudApi();
    const { recovered, remaining } = await recoverPending(api, projectId);
    if (!startAnother && recovered) return;
    if (!startAnother && remaining.length)
      throw new PendingCloudImageRenderError();

    const cloudProjectId = await ensureCloudMirrorOfLocalProject(
      api,
      projectId
    );
    const mirrorAsset = (assetId: string) =>
      ensureCloudImageAsset(api, assetId, cloudProjectId);
    const settings = await mirrorImg2ImgSettings(payload.settings, mirrorAsset);
    const sourceAsset = payload.source_asset
      ? await mirrorAsset(payload.source_asset)
      : undefined;

    // One submission per cloud timeline makes recovery unambiguous even if
    // the provider accepted payment and the client never received the reply.
    const { id: timelineId } = await api.post<{ id: string }>(
      `/timelines/${cloudProjectId}`,
      { name: "Image results" }
    );
    if (!timelineId) throw new Error("Cloud Mago did not return a timeline id");
    const render: PendingRender = {
      timelineId,
      shotId: payload.timeline_id,
      sourceAssetId: payload.source_asset,
      frame: payload.frame ?? 0,
      name,
      model: payload.render_model,
      settings: payload.settings
    };
    await savePending(projectId, cloudProjectId, [...remaining, render]);
    let response: unknown;
    try {
      response = await api.post("/assets/img2img/render", {
        ...payload,
        timeline_id: timelineId,
        source_asset: sourceAsset,
        settings
      });
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (
        status !== undefined &&
        status >= HttpStatusCode.BadRequest &&
        status < HttpStatusCode.InternalServerError &&
        status !== HttpStatusCode.RequestTimeout &&
        status !== HttpStatusCode.Conflict
      ) {
        await savePending(projectId, cloudProjectId, remaining);
        throw error;
      }
      throw new PendingCloudImageRenderError(undefined, { cause: error });
    }
    const clip = readClip(response);
    if (!clip) throw new PendingCloudImageRenderError();
    try {
      await savePending(projectId, cloudProjectId, [
        ...remaining,
        { ...render, clip }
      ]);
      await registerClip(projectId, render, clip);
      await savePending(projectId, cloudProjectId, remaining);
    } catch (error) {
      throw new PendingCloudImageRenderError(undefined, { cause: error });
    }
  });
