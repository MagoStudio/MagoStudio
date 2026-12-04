import { Tooltip } from "@components/Tooltip";
import { useTranslation } from "react-i18next";

type Props = {
  children: React.ReactNode;
  isVisible: boolean;
  onDismiss: () => void;
};

export const StudioPlanRequiredForNsfwTooltip: React.FC<Props> = ({
  children,
  isVisible,
  onDismiss
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col" onMouseLeave={onDismiss}>
      <Tooltip
        isVisible={isVisible}
        placement="top"
        textContent={t(
          "script_project.runmux_safe_mode_input.studio_plan_required_tooltip"
        )}
        trigger={children}
      />
    </div>
  );
};
