import { Text } from "@components/Text";
import { TooltipIcon } from "@components/TooltipIcon";
import { useTooltip } from "@hooks/useTooltip";
import { useTranslation } from "react-i18next";

export const ImageResultPrototypeFailedBadge: React.FC = () => {
  const { t } = useTranslation();
  const { visible, showTooltip, hideTooltip } = useTooltip();

  return (
    <div
      className="flex items-center gap-1"
      onMouseEnter={showTooltip}
      onMouseLeave={hideTooltip}
    >
      <Text variant="xs" color="glyph-error" whiteSpace="nowrap">
        {t("status.unknown_error.label")}
      </Text>
      <TooltipIcon isVisible={visible} variant="info" iconColor="glyph-error">
        {t("notifications.img2img_generation_failed.description")}
      </TooltipIcon>
    </div>
  );
};
