/* oxlint-disable custom-react/no-use-effect -- legitimate external sync: rewrites a retired shot engine and the settings enforced for non-team members on the backend once the loaded project reveals them */
import { useUser } from "@clerk/react";
import { useBulkRendersRunsForProject } from "@domains/bulkRendersRun/useBulkRendersRuns";
import { useCurrentSubscription } from "@domains/payment/useCurrentSubscription";
import { useDoesSubscriptionAllowUnsafe } from "@domains/payment/useDoesSubscriptionAllowUnsafe";
import { useIsRawTeamMember } from "@hooks/userLocalStorage/useIsRawTeamMember";
import { useEffect, useRef } from "react";

import { useSaveProjectSettingsPatch } from "./useSaveProjectSettingsPatch";
import { buildScriptProjectSettingsCorrection } from "./utils/buildScriptProjectSettingsCorrection";
import { isPlanRunFinished } from "./utils/isPlanRunFinished";

export const useCorrectScriptProjectSettingsOnLoad = (
  projectId: string | undefined,
  isRunActiveInThisTab: boolean
) => {
  const { project, saveProjectSettingsPatchAsync } =
    useSaveProjectSettingsPatch(projectId);
  const { data: projectPlans } = useBulkRendersRunsForProject(projectId);
  const { isLoaded: isSignedInUserLoaded } = useUser();
  const isTeamMember = useIsRawTeamMember();
  const { subscriptionType } = useCurrentSubscription();
  const doesSubscriptionAllowUnsafe = useDoesSubscriptionAllowUnsafe();
  const correctionAttemptedKey = useRef<string | undefined>(undefined);

  const areProjectPlansLoaded = projectPlans !== undefined;
  const isAnyProjectPlanRunning = (projectPlans ?? []).some(
    (plan) => !isPlanRunFinished(plan.status)
  );
  const isSubscriptionKnown = subscriptionType !== undefined;
  const areUserAndSubscriptionLoaded =
    isSignedInUserLoaded && isSubscriptionKnown;
  const projectSettingsCorrection = areUserAndSubscriptionLoaded
    ? buildScriptProjectSettingsCorrection({
        project,
        isTeamMember,
        doesSubscriptionAllowUnsafe
      })
    : undefined;
  const shouldCorrectProjectSettings =
    projectSettingsCorrection !== undefined &&
    areProjectPlansLoaded &&
    !isAnyProjectPlanRunning &&
    !isRunActiveInThisTab;

  /* oxlint-disable react-you-might-not-need-an-effect/no-event-handler -- the stored settings arrive from a fetch, not a user event, so rewriting them is external sync rather than a handler the caller could own */
  useEffect(() => {
    if (!projectId || !projectSettingsCorrection) return;
    if (!shouldCorrectProjectSettings) return;
    const correctionKey = `${projectId}:${JSON.stringify(projectSettingsCorrection)}`;
    if (correctionAttemptedKey.current === correctionKey) return;
    correctionAttemptedKey.current = correctionKey;
    void saveProjectSettingsPatchAsync(projectSettingsCorrection)?.catch(() => {
      correctionAttemptedKey.current = undefined;
    });
  }, [
    projectId,
    shouldCorrectProjectSettings,
    projectSettingsCorrection,
    saveProjectSettingsPatchAsync
  ]);
  /* oxlint-enable react-you-might-not-need-an-effect/no-event-handler */
};
