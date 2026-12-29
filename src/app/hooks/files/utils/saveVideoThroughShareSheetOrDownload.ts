import { fetchFileBypassingPlaybackCache } from "@app/utils/files/fetchFileBypassingPlaybackCache";
import { downloadFile, triggerBlobDownload } from "@hooks/files/utils";

const MP4_VIDEO_TYPE = "video/mp4";

const fetchVideoBlobBypassingPlaybackCache = async (
  videoUrl: string
): Promise<Blob | null> => {
  try {
    const response = await fetchFileBypassingPlaybackCache(videoUrl);
    return response.ok ? await response.blob() : null;
  } catch {
    return null;
  }
};

export const saveVideoThroughShareSheetOrDownload = async ({
  videoUrl,
  filename,
  fetchVideoBlob = fetchVideoBlobBypassingPlaybackCache
}: {
  videoUrl: string;
  filename: string;
  fetchVideoBlob?: (videoUrl: string) => Promise<Blob | null>;
}): Promise<{ wasVideoSaved: boolean }> => {
  const isDeviceControlledByTouch =
    window.matchMedia("(pointer: coarse)").matches;
  const videoBlob = isDeviceControlledByTouch
    ? await fetchVideoBlob(videoUrl)
    : null;
  if (!videoBlob) {
    return { wasVideoSaved: await downloadFile(videoUrl, filename) };
  }

  const videoFile = new File([videoBlob], filename, {
    type: videoBlob.type || MP4_VIDEO_TYPE
  });
  const canBrowserShareVideoFile =
    navigator.canShare?.({ files: [videoFile] }) ?? false;
  if (!canBrowserShareVideoFile) {
    triggerBlobDownload(videoBlob, filename);
    return { wasVideoSaved: true };
  }

  try {
    await navigator.share({ files: [videoFile] });
  } catch (err) {
    const wasShareSheetClosedByUser =
      err instanceof DOMException && err.name === "AbortError";
    if (wasShareSheetClosedByUser) return { wasVideoSaved: false };
    triggerBlobDownload(videoBlob, filename);
  }
  return { wasVideoSaved: true };
};
