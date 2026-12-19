import { isFreePreviewPaywallOpenAtom } from "@store/atoms";
import { useAtomValue } from "jotai";

import { FreePreviewPaywall } from "./FreePreviewPaywall";

export const FreePreviewPaywallHost: React.FC = () => {
  const isOpen = useAtomValue(isFreePreviewPaywallOpenAtom);

  if (!isOpen) return null;

  return <FreePreviewPaywall />;
};
