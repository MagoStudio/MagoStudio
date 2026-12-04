import { Checkbox } from "@components/Checkbox";
import { useTranslation } from "react-i18next";

type Props = {
  isRunmuxSafeModeEnabled: boolean;
  isDisabled: boolean;
  onChange: (shouldEnableRunmuxSafeMode: boolean) => void;
};

export const RunmuxSafeModeCheckbox: React.FC<Props> = ({
  isRunmuxSafeModeEnabled,
  isDisabled,
  onChange
}) => {
  const { t } = useTranslation();

  return (
    <Checkbox
      inputId="script-project-runmux-safe-mode"
      isChecked={isRunmuxSafeModeEnabled}
      disabled={isDisabled}
      label={t("script_project.runmux_safe_mode_input.label")}
      onChange={(event) => onChange(event.target.checked)}
    />
  );
};
