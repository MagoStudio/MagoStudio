import { Dropdown } from "@components/Dropdown";
import { useTranslation } from "react-i18next";

import {
  MINIMAX_H3_SPEEDUP_IDS,
  isDeprecatedH3Speedup,
  type MiniMaxH3Speedup
} from "../../../../../../desktop/shared/minimaxH3Speedups";

type Props = {
  steps: MiniMaxH3Speedup | "model_settings";
  configuredFilename?: string;
  isDisabled: boolean;
  isStepLoraInstalled: (steps: MiniMaxH3Speedup) => boolean;
  onChange: (nextSteps: MiniMaxH3Speedup | "model_settings") => void;
};

export const LocalH3StepsDropdown: React.FC<Props> = ({
  steps,
  configuredFilename,
  isDisabled,
  isStepLoraInstalled,
  onChange
}) => {
  const { t } = useTranslation();
  const items = MINIMAX_H3_SPEEDUP_IDS.map((optionSteps) => ({
    key: optionSteps,
    muted: isDeprecatedH3Speedup(optionSteps),
    label: t(`script_project.h3_speedups.${optionSteps}`),
    badge: isStepLoraInstalled(optionSteps)
      ? undefined
      : t("script_project.local_h3_steps_not_installed.label")
  }));

  return (
    <Dropdown
      aria-label={t("script_project.local_h3_steps_input.label")}
      isDisabled={isDisabled}
      selectedKey={String(steps)}
      items={
        configuredFilename
          ? [
              {
                key: "model_settings",
                label: t("script_project.h3_speedups.model_settings", {
                  filename: configuredFilename
                })
              },
              ...items
            ]
          : items
      }
      onSelectionChange={(key) => onChange(key as Props["steps"])}
      className="w-64 max-w-full"
      popoverWidth="content"
      data-testid="script-project-local-h3-steps"
    />
  );
};
