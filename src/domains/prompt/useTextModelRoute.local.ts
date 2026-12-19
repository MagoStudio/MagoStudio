import { useQuery } from "@tanstack/react-query";

import { isCloudAccountActive } from "@/platform/cloudAccount";
import { queryKeys } from "@/queryKeys";

import { resolveTextModelRoute } from "../../../desktop/shared/textModelRoute";

export type TextModelRoute = "local" | "cloud";

/** Keep rewrite actions disabled until the saved choice is known, including
 * after a settings read fails. Never infer permission to upload references. */
export const useTextModelRoute = (): {
  route: TextModelRoute;
  routeLabel?: string;
  isRoutePending: boolean;
} => {
  // Without the bridge (Storybook, unit tests) there is no setting to wait for;
  // a disabled query would otherwise report pending forever.
  const hasBridge = typeof window !== "undefined" && !!window.mago;
  const { data, isError } = useQuery({
    queryKey: queryKeys.comfySettings.all,
    queryFn: () => window.mago.comfy.get(),
    enabled: hasBridge,
    staleTime: Infinity
  });
  const route = resolveTextModelRoute({
    provider: data?.textModelProvider ?? "cloud",
    isCloudAccountActive: isCloudAccountActive()
  });
  if (hasBridge && (isError || !data?.textModelProvider))
    return { route, isRoutePending: true };
  return { route, routeLabel: `(${route})`, isRoutePending: false };
};
