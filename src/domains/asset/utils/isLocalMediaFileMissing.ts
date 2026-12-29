const LOCAL_MEDIA_PROTOCOL = "mago-media:";
const HTTP_NOT_FOUND = 404;

export const isLocalMediaFileMissing = async (
  mediaUrl: string | undefined
): Promise<boolean> => {
  if (!mediaUrl?.startsWith(LOCAL_MEDIA_PROTOCOL)) return false;
  try {
    const response = await fetch(mediaUrl, { method: "HEAD" });
    return response.status === HTTP_NOT_FOUND;
  } catch {
    return false;
  }
};
