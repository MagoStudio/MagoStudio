import { Checkbox } from "@components/Checkbox";
import { StudioPlanRequiredForNsfwTooltip } from "@home/components/StudioPlanRequiredForNsfwTooltip";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const RunmuxSafeModeLockedOnCheckbox: React.FC<{
  isDisabled?: boolean;
}> = ({ isDisabled }) => {
  const { t } = useTranslation();
  const [isStudioPlanTooltipVisible, setIsStudioPlanTooltipVisible] =
    useState(false);

  return (
    <StudioPlanRequiredForNsfwTooltip
      isVisible={isStudioPlanTooltipVisible}
      onDismiss={() => setIsStudioPlanTooltipVisible(false)}
    >
      <Checkbox
        inputId="script-project-runmux-safe-mode-locked-on"
        disabled={isDisabled}
        isChecked
        label={t("script_project.runmux_safe_mode_input.label")}
        onChange={() => setIsStudioPlanTooltipVisible(true)}
      />
    </StudioPlanRequiredForNsfwTooltip>
  );
};
