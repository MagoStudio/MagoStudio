import { Img2ImgRenderStatus } from "@models/img2img/types";

const PERCENT_PER_PROGRESS_FRACTION = 100;

const LOCAL_QUEUE_STATUS_TO_IMG2IMG_RENDER_STATUS: Record<
  string,
  Img2ImgRenderStatus
> = {
  FINISHED: Img2ImgRenderStatus.SUCCESS,
  ERROR: Img2ImgRenderStatus.FAILED,
  CANCELLED: Img2ImgRenderStatus.CANCELLED,
  INPROGRESS: Img2ImgRenderStatus.RUNNING
};

export interface LocalImg2ImgRenderStatus {
  data: Record<string, unknown>;
  output_url?: string;
  progress: number;
  render_status: Img2ImgRenderStatus;
}

export const toLocalImg2ImgRenderStatus = (localQueueItem: {
  status: unknown;
  asset_id?: unknown;
  render_model?: unknown;
  progress?: unknown;
  data?: unknown;
}): LocalImg2ImgRenderStatus => {
  const progressPercent = Number(localQueueItem.progress ?? 0);
  const data = (localQueueItem.data ?? {}) as Record<string, unknown>;
  const settings = data.settings;
  return {
    data:
      typeof localQueueItem.render_model === "string" &&
      settings &&
      typeof settings === "object" &&
      !("render_model" in settings && typeof settings.render_model === "string")
        ? {
            ...data,
            settings: { ...settings, render_model: localQueueItem.render_model }
          }
        : data,
    ...(localQueueItem.status === "FINISHED" &&
    typeof localQueueItem.asset_id === "string"
      ? {
          output_url: `mago-media://asset/${encodeURIComponent(localQueueItem.asset_id)}`
        }
      : {}),
    progress: Number.isFinite(progressPercent)
      ? progressPercent / PERCENT_PER_PROGRESS_FRACTION
      : 0,
    render_status:
      LOCAL_QUEUE_STATUS_TO_IMG2IMG_RENDER_STATUS[
        String(localQueueItem.status)
      ] ?? Img2ImgRenderStatus.QUEUED
  };
};
