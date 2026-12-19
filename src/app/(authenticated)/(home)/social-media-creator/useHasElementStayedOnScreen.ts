import { useRef, useState } from "react";
import { useIntersectionObserver } from "usehooks-ts";

export const useHasElementStayedOnScreen = ({
  stayDurationMs
}: {
  stayDurationMs: number;
}) => {
  const [hasElementStayedOnScreen, setHasElementStayedOnScreen] =
    useState(false);
  const stayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { ref } = useIntersectionObserver({
    onChange: (isElementOnScreen) => {
      if (stayTimeoutRef.current) clearTimeout(stayTimeoutRef.current);
      stayTimeoutRef.current = null;
      if (!isElementOnScreen || hasElementStayedOnScreen) return;
      stayTimeoutRef.current = setTimeout(
        () => setHasElementStayedOnScreen(true),
        stayDurationMs
      );
    }
  });

  return { ref, hasElementStayedOnScreen };
};
