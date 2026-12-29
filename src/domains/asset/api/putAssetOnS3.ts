import { PERCENTAGE_MULTIPLIER } from "@constants";
import { waitUntilOnlineOrAborted } from "@utils/waitUntilOnlineOrAborted";
import axios from "axios";

const HTTP_SERVER_ERROR_MIN = 500;

const isRetryableUploadError = (error: unknown): boolean => {
  if (!axios.isAxiosError(error) || axios.isCancel(error)) return false;
  const status = error.response?.status;
  return status === undefined || status >= HTTP_SERVER_ERROR_MIN;
};

export const uploadAssetToS3 = async (params: {
  s3_url: string;
  file: File;
  onUploadProgress?: (progress: number) => void;
  signal?: AbortSignal;
  timeoutMs?: number;
  maxAttempts?: number;
}): Promise<void> => {
  const {
    s3_url,
    file,
    onUploadProgress,
    signal,
    timeoutMs,
    maxAttempts = 1
  } = params;

  for (let attempt = 1; ; attempt += 1) {
    await waitUntilOnlineOrAborted(signal);
    try {
      const response = await axios.put(s3_url, file, {
        headers: {
          "Content-Type": file.type
        },
        signal,
        timeout: timeoutMs,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.lengthComputable && progressEvent.total) {
            const progress = Math.round(
              (progressEvent.loaded * PERCENTAGE_MULTIPLIER) /
                progressEvent.total
            );
            if (onUploadProgress) {
              onUploadProgress(progress);
            }
          } else if (onUploadProgress) {
            onUploadProgress(-1);
          }
        }
      });

      return response.data;
    } catch (error) {
      if (attempt >= maxAttempts || !isRetryableUploadError(error)) {
        throw error;
      }
    }
  }
};
