import { useCallback, useSyncExternalStore } from "react";

const MAX_TIMEOUT_MS = 2_147_483_647;

export const useDraftExpired = (deadline: string | undefined) => {
  const expiresAt = Date.parse(deadline ?? "");
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!Number.isFinite(expiresAt)) return () => {};
      let timer: ReturnType<typeof setTimeout>;
      const schedule = () => {
        const remaining = expiresAt - Date.now();
        if (remaining <= 0) notify();
        else timer = setTimeout(schedule, Math.min(remaining, MAX_TIMEOUT_MS));
      };
      schedule();
      return () => clearTimeout(timer);
    },
    [expiresAt]
  );

  return useSyncExternalStore(
    subscribe,
    () => Date.now() >= expiresAt,
    () => false
  );
};
