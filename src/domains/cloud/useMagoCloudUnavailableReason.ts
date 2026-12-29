import { useIsNetworkOnline } from "@hooks/useIsNetworkOnline";

import { isLocalApp } from "@/platform/localDesktop";
import { isCloudRenderAvailable } from "@/platform/renderTarget";

export type MagoCloudUnavailableReason = "signed-out" | "no-network";

export const useMagoCloudUnavailableReason =
  (): MagoCloudUnavailableReason | null => {
    const isNetworkOnline = useIsNetworkOnline();
    if (!isLocalApp) return null;
    if (!isCloudRenderAvailable()) return "signed-out";
    return isNetworkOnline ? null : "no-network";
  };
