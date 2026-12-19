import { isFreePreviewPaywallOpenAtom } from "@store/atoms";
import { useSetAtom } from "jotai";

export const useOpenFreePreviewPaywall = (): (() => void) => {
  const setOpen = useSetAtom(isFreePreviewPaywallOpenAtom);
  return () => setOpen(true);
};
