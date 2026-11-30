import { VideoEngine } from "@models/video/types";
import { useQuery } from "@tanstack/react-query";

import { isComfyLocalVideoModel } from "@/platform/localVideoModels";

import { type MiniMaxH3Speedup } from "../../../../../desktop/shared/minimaxH3Speedups";
import type { MiniMaxH3StepLoraSteps } from "../../../../../desktop/shared/minimaxH3StepLoras";
import { isLocalShotsSetupReady } from "../utils/isLocalShotsSetupReady";

export const useLocalVideoReady = (
  model: VideoEngine,
  settings: Record<string, unknown>
) => {
  const enabled = isComfyLocalVideoModel(model);
  const result = useQuery({
    queryKey: ["local-video-setup", model, settings],
    queryFn: () =>
      window.mago.comfy.modelStatus({
        model: model as Parameters<
          typeof window.mago.comfy.modelStatus
        >[0]["model"],
        settings
      }),
    enabled,
    retry: false,
    refetchInterval: 5000
  });
  return !enabled || (!result.isError && result.data?.ready === true);
};

export const useLocalShotsReady = (
  enabled: boolean,
  steps: MiniMaxH3StepLoraSteps | MiniMaxH3Speedup | "model_settings"
) => {
  const result = useQuery({
    queryKey: ["local-script-setup"],
    queryFn: () => window.mago.comfy.scriptSetupStatus(),
    enabled,
    retry: false,
    refetchInterval: 5000
  });
  return (
    !enabled ||
    (!result.isError &&
      result.data !== undefined &&
      isLocalShotsSetupReady(result.data, steps))
  );
};
