import { ShotGenerateResult } from "@schemas/scriptProject";
import { useToast } from "@store/useToast";
import { useTranslation } from "react-i18next";

import {
  HAPPY_WAN_SHOT_RENDER_ENGINE,
  SHOT_RENDER_ENGINE_LABEL_KEY_BY_ENGINE
} from "./constants";
import { useGenerateProjectShots as useGenerateProjectShotsMutation } from "./data/useGenerateProjectShots";
import { useMutationRetryRegistry } from "./useMutationRetryRegistry";
import { useReportScriptProjectFailure } from "./useReportScriptProjectFailure";
import { isEngineUnavailableError } from "./utils/isEngineUnavailableError";
import { isRunmuxSeedance2_5ShotRenderEngine } from "./utils/isRunmuxSeedance2_5ShotRenderEngine";
import { isSelectableShotRenderEngine } from "./utils/isSelectableShotRenderEngine";

export const useGenerateProjectShots = ({
  onSuccess,
  onError
}: {
  onSuccess: (result: ShotGenerateResult) => void;
  onError: (error: unknown) => void;
}) => {
  const { t } = useTranslation();
  const { showErrorToast } = useToast();
  const reportScriptProjectFailure = useReportScriptProjectFailure();

  const { findRetryForRequest, withRetryRegistered } =
    useMutationRetryRegistry();

  const generateProjectShotsMutation = useGenerateProjectShotsMutation({
    onSuccess,
    onError: (error, request) => {
      const requestedShotEngine = request.videoSettings?.engine;
      const isRequestedShotEngineUnavailable =
        isEngineUnavailableError(error) &&
        isSelectableShotRenderEngine(requestedShotEngine) &&
        (isRunmuxSeedance2_5ShotRenderEngine(requestedShotEngine) ||
          requestedShotEngine === HAPPY_WAN_SHOT_RENDER_ENGINE);

      if (isRequestedShotEngineUnavailable) {
        showErrorToast({
          message: t("script_project.shot_engine_unavailable.description", {
            engine: t(
              SHOT_RENDER_ENGINE_LABEL_KEY_BY_ENGINE[requestedShotEngine]
            )
          })
        });
      } else {
        reportScriptProjectFailure(
          error,
          t("script_project.generate_shots_failed.description"),
          findRetryForRequest(request)
        );
      }
      onError(error);
    }
  });

  return withRetryRegistered(generateProjectShotsMutation);
};
