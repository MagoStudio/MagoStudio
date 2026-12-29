import type { Short } from "@schemas/short";

export const SHORT_POLL_INTERVAL_MS = 5000;
export const SHORT_POLL_INTERVAL_WHILE_SERVER_UNREACHABLE_MS = 30_000;
export const SHORT_POLL_INTERVAL_IN_HIDDEN_TAB_MS = 30_000;

export const resolveShortPollIntervalMs = ({
  short,
  hasLatestShortCheckFailed,
  isBrowserTabHidden
}: {
  short: Short | undefined;
  hasLatestShortCheckFailed: boolean;
  isBrowserTabHidden: boolean;
}): number | false => {
  const isShortRunInProgress = short?.pipeline.status === "running";
  const isSubtitlesPassRunning = short?.final?.captions?.status === "PENDING";
  const isSoundtrackBeingMixed = short?.final?.soundtrack?.status === "PENDING";
  const isNewVersionBeingMade = (short?.exports ?? []).some(
    (shortExport) => shortExport.current && shortExport.status === "pending"
  );
  if (
    !isShortRunInProgress &&
    !isSubtitlesPassRunning &&
    !isSoundtrackBeingMixed &&
    !isNewVersionBeingMade
  )
    return false;
  if (hasLatestShortCheckFailed)
    return SHORT_POLL_INTERVAL_WHILE_SERVER_UNREACHABLE_MS;
  return isBrowserTabHidden
    ? SHORT_POLL_INTERVAL_IN_HIDDEN_TAB_MS
    : SHORT_POLL_INTERVAL_MS;
};
