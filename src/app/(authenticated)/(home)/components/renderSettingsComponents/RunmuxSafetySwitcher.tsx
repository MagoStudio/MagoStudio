import { useIsRunmuxSafeModeOptOutAvailableForUser } from "@domains/scriptProject/useIsRunmuxSafeModeOptOutAvailableForUser";

import { RenderSettingComponentProps } from "./interface";
import { OnOffSwitcherInput } from "./OnOffSwitcherInput";
import { SafetyLockedOnSwitcher } from "./SafetyLockedOnSwitcher";

export const RunmuxSafetySwitcher: React.FC<
  RenderSettingComponentProps<boolean>
> = (props) => {
  const isRunmuxSafeModeOptOutAvailableForUser =
    useIsRunmuxSafeModeOptOutAvailableForUser();

  if (!isRunmuxSafeModeOptOutAvailableForUser) {
    return <SafetyLockedOnSwitcher />;
  }

  return <OnOffSwitcherInput {...props} />;
};
