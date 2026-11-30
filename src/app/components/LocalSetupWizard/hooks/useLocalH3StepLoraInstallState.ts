import { useQuery } from "@tanstack/react-query";

import {
  MINIMAX_H3_SPEEDUPS,
  type MiniMaxH3Speedup
} from "../../../../../desktop/shared/minimaxH3Speedups";

const INSTALL_STATE_REFETCH_MS = 5000;

export const useLocalH3StepLoraInstallState = (isLocalProject: boolean) => {
  const scriptSetup = useQuery({
    queryKey: ["local-script-setup"],
    queryFn: () => window.mago.comfy.scriptSetupStatus(),
    enabled: isLocalProject,
    retry: false,
    refetchInterval: INSTALL_STATE_REFETCH_MS
  });

  const isStepLoraInstalled = (id: MiniMaxH3Speedup) => {
    const filename = MINIMAX_H3_SPEEDUPS[id].filename;
    const setup = scriptSetup.data;
    return [
      ...(setup?.models ?? []),
      ...(setup?.optionalStepLoras ?? []),
      ...(setup?.legacySpeedups ?? [])
    ].some((item) => item.name === filename && item.status === "installed");
  };

  return {
    configuredSpeedup: scriptSetup.data?.configuredSpeedup,
    defaultSpeedup: scriptSetup.data?.defaultSpeedup ?? "pika_flex_8_step",
    isStepLoraInstalled
  };
};
