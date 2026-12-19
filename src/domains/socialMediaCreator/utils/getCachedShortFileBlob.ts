import { fetchFileBypassingPlaybackCache } from "@app/utils/files/fetchFileBypassingPlaybackCache";
import {
  cacheGet,
  cacheSet,
  type CacheType
} from "@domains/asset/utils/cacheStorage";

export const getCachedShortFileBlob = async ({
  cacheType,
  cacheKey,
  fileUrl
}: {
  cacheType: CacheType;
  cacheKey: string;
  fileUrl: string;
}): Promise<Blob> => {
  const cachedFileBlob = await cacheGet(cacheType, cacheKey);
  if (cachedFileBlob?.size) return cachedFileBlob;

  const response = await fetchFileBypassingPlaybackCache(fileUrl);
  if (!response.ok)
    throw new Error(`The file could not load: ${response.status}`);
  const fetchedFileBlob = await response.blob();
  if (!fetchedFileBlob.size) throw new Error("The file has no bytes yet");

  cacheSet(cacheType, cacheKey, fetchedFileBlob).catch((cacheError) => {
    console.warn("The file could not be cached:", cacheError);
  });
  return fetchedFileBlob;
};
