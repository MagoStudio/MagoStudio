import { useToast } from "@store/useToast";
import { useTranslation } from "react-i18next";

import { SHOT_RENDER_ENGINE_LABEL_KEY_BY_ENGINE } from "./constants";
import { useGenerateProjectShots as useGenerateProjectShotsMutation } from "./data/useGenerateProjectShots";
import { useMutationRetryRegistry } from "./useMutationRetryRegistry";
import { useReportScriptProjectFailure } from "./useReportScriptProjectFailure";
import { isEngineUnavailableError } from "./utils/isEngineUnavailableError";
import { isRunmuxSeedance2_5ShotRenderEngine } from "./utils/isRunmuxSeedance2_5ShotRenderEngine";
import { isSelectableShotRenderEngine } from "./utils/isSelectableShotRenderEngine";

export const useGenerateProjectShots = () => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();
  const reportScriptProjectFailure = useReportScriptProjectFailure();

  const { findRetryForRequest, withRetryRegistered } =
    useMutationRetryRegistry();

  const generateProjectShotsMutation = useGenerateProjectShotsMutation({
    onError: (error, request) => {
      const requestedShotEngine = request.videoSettings?.engine;
      const isRequestedShotEngineUnavailable =
        isEngineUnavailableError(error) &&
        isSelectableShotRenderEngine(requestedShotEngine) &&
        isRunmuxSeedance2_5ShotRenderEngine(requestedShotEngine);

      if (isRequestedShotEngineUnavailable) {
        showErrorToast({
          message: t("script_project.shot_engine_unavailable.description", {
            engine: t(
              SHOT_RENDER_ENGINE_LABEL_KEY_BY_ENGINE[requestedShotEngine]
            )
          })
        });
        return;
      }

      reportScriptProjectFailure(
        error,
        t("script_project.generate_shots_failed.description"),
        findRetryForRequest(request)
      );
    }
  });

  return withRetryRegistered(generateProjectShotsMutation);
};
