import { PERCENTAGE_MULTIPLIER } from "@constants";
import { waitUntilOnlineOrAborted } from "@utils/waitUntilOnlineOrAborted";

import { getLocalDesktopApi } from "@/platform/localDesktop";

/** Desktop version of the S3 upload. The renderer's origin is not allowed by
 * the bucket's CORS policy, so the bytes are handed to the main process, which
 * PUTs them to the presigned URL instead of the browser doing it. */
export const uploadAssetToS3 = async (params: {
  s3_url: string;
  file: File;
  onUploadProgress?: (progress: number) => void;
  signal?: AbortSignal;
  timeoutMs?: number;
  maxAttempts?: number;
  contentType?: string;
}): Promise<void> => {
  const { s3_url, file, onUploadProgress } = params;
  await waitUntilOnlineOrAborted(params.signal);
  const signal = params.timeoutMs
    ? AbortSignal.any([
        ...(params.signal ? [params.signal] : []),
        AbortSignal.timeout(params.timeoutMs)
      ])
    : params.signal;
  signal?.throwIfAborted();
  const cloud = getLocalDesktopApi().cloud;
  const uploadId = crypto.randomUUID();
  const unsubscribe = cloud.onUploadProgress(({ assetId, fraction }) => {
    if (assetId !== uploadId) return;
    onUploadProgress?.(Math.round(fraction * PERCENTAGE_MULTIPLIER));
  });
  const cancel = () => void cloud.cancelUploadBytes(uploadId);
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    const bytes = await file.arrayBuffer();
    for (let attempt = 1; ; attempt++) {
      await waitUntilOnlineOrAborted(signal);
      signal?.throwIfAborted();
      try {
        await cloud.uploadBytes({
          uploadId,
          presignedUrl: s3_url,
          contentType:
            params.contentType || file.type || "application/octet-stream",
          bytes
        });
        return;
      } catch (error) {
        if (attempt >= (params.maxAttempts ?? 1) || signal?.aborted)
          throw error;
      }
    }
  } finally {
    signal?.removeEventListener("abort", cancel);
    unsubscribe();
  }
};
