import { OnOffSwitcherInput } from "@home/components/renderSettingsComponents/OnOffSwitcherInput";
import { StudioPlanRequiredForNsfwTooltip } from "@home/components/StudioPlanRequiredForNsfwTooltip";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const SafetyLockedOnSwitcher: React.FC = () => {
  const { t } = useTranslation();
  const [isStudioPlanTooltipVisible, setIsStudioPlanTooltipVisible] =
    useState(false);

  return (
    <StudioPlanRequiredForNsfwTooltip
      isVisible={isStudioPlanTooltipVisible}
      onDismiss={() => setIsStudioPlanTooltipVisible(false)}
    >
      <div className="w-full">
        <OnOffSwitcherInput
          key="isSafetyOnLockedOn"
          name="isSafetyOnLockedOn"
          label={t("script_project.runmux_safe_mode_input.label")}
          ariaLabel={t("script_project.runmux_safe_mode_input.label")}
          labelCaption=""
          tooltip=""
          value
          defaultValue
          setValue={(nextIsSafetyOn) =>
            setIsStudioPlanTooltipVisible(nextIsSafetyOn === false)
          }
        />
      </div>
    </StudioPlanRequiredForNsfwTooltip>
  );
};
