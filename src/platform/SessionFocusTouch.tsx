import { useSession } from "@platform/identity";
import { useRef } from "react";
import { useEventListener } from "usehooks-ts";

const MINIMUM_TOUCH_INTERVAL_MS = 5_000;

export const SessionFocusTouch = () => {
  const { session } = useSession();
  const lastTouchedAtMsRef = useRef(Number.NEGATIVE_INFINITY);

  useEventListener("focus", () => {
    const nowMs = Date.now();
    const sessionWasJustTouched =
      nowMs - lastTouchedAtMsRef.current < MINIMUM_TOUCH_INTERVAL_MS;
    if (!session || sessionWasJustTouched) return;

    lastTouchedAtMsRef.current = nowMs;
    void session.touch().catch((error: unknown) => {
      console.warn("Cloud session could not be refreshed on focus", error);
    });
  });

  return null;
};
