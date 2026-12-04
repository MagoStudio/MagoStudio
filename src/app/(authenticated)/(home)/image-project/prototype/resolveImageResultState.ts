import { Img2ImgRenderStatus } from "@models/img2img/types";

export type ImageResultState = "generating" | "finished" | "failed";

const FAILED_RENDER_STATUSES: readonly string[] = [
  Img2ImgRenderStatus.FAILED,
  Img2ImgRenderStatus.TIMEOUT,
  Img2ImgRenderStatus.CANCELLED
];

export const resolveImageResultState = (
  renderStatus: string | undefined,
  resultImageUrl: string | undefined
): ImageResultState => {
  if (renderStatus === Img2ImgRenderStatus.SUCCESS && resultImageUrl) {
    return "finished";
  }
  if (renderStatus && FAILED_RENDER_STATUSES.includes(renderStatus)) {
    return "failed";
  }
  return "generating";
};
