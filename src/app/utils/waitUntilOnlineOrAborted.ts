import { onlineManager } from "@tanstack/react-query";

export const waitUntilOnlineOrAborted = (signal?: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    if (onlineManager.isOnline() || signal?.aborted) {
      resolve();
      return;
    }
    const stopWaiting = () => {
      unsubscribeFromNetwork();
      signal?.removeEventListener("abort", stopWaiting);
      resolve();
    };
    const unsubscribeFromNetwork = onlineManager.subscribe((isOnline) => {
      if (isOnline) stopWaiting();
    });
    signal?.addEventListener("abort", stopWaiting, { once: true });
  });
