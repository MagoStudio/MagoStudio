import { onlineManager } from "@tanstack/react-query";

import { waitUntilOnlineOrAborted } from "./waitUntilOnlineOrAborted";

export const retryAfterReconnect = async <TResult>(
  readThenWrite: () => Promise<TResult>
): Promise<TResult> => {
  for (;;) {
    await waitUntilOnlineOrAborted();
    try {
      return await readThenWrite();
    } catch (err) {
      if (onlineManager.isOnline()) throw err;
    }
  }
};
