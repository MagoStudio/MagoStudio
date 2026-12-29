/* oxlint-disable custom-react/no-use-effect -- legitimate external sync: rewrites a retired shot engine and the settings enforced for non-team members on the backend once the loaded project reveals them */
import { useCurrentSubscription } from "@domains/payment/useCurrentSubscription";
import { useDoesSubscriptionAllowUnsafe } from "@domains/payment/useDoesSubscriptionAllowUnsafe";
import { usePlans } from "@domains/plan/usePlans";
import { useIsRawTeamMember } from "@hooks/userLocalStorage/useIsRawTeamMember";
import { useUser } from "@platform/identity";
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
  const { isLoaded: isSignedInUserLoaded } = useUser();
  const isTeamMember = useIsRawTeamMember();
  const { subscriptionType } = useCurrentSubscription();
  const doesSubscriptionAllowUnsafe = useDoesSubscriptionAllowUnsafe();
  const correctionAttemptedKey = useRef<string | undefined>(undefined);

  const isLocalProject = project?.origin === "local";
  const isSubscriptionKnown = subscriptionType !== undefined;
  const areUserAndSubscriptionLoaded =
    isSignedInUserLoaded && isSubscriptionKnown;
  const projectSettingsCorrection =
    areUserAndSubscriptionLoaded && !isLocalProject
      ? buildScriptProjectSettingsCorrection({
          project,
          isTeamMember,
          doesSubscriptionAllowUnsafe
        })
      : undefined;
  const projectPlans = usePlans({
    projectId,
    enabled: !!projectId && projectSettingsCorrection !== undefined
  });
  const areProjectPlansLoaded =
    projectPlans.isSuccess &&
    projectPlans.isFetchedAfterMount &&
    projectPlans.fetchStatus === "idle";
  const isAnyProjectPlanRunning = projectPlans.data?.some(
    (plan) => !isPlanRunFinished(plan.status)
  );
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
