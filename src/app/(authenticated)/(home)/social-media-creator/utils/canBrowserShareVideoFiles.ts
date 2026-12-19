const MP4_VIDEO_TYPE = "video/mp4";

export const canBrowserShareVideoFiles = (): boolean => {
  const probeVideoFile = new File([], "probe.mp4", { type: MP4_VIDEO_TYPE });
  return navigator.canShare?.({ files: [probeVideoFile] }) ?? false;
};
