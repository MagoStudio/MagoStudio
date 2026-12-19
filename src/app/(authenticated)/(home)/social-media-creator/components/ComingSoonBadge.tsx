import { Badge } from "@components/Badge";
import { useTranslation } from "react-i18next";

export const ComingSoonBadge: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Badge
      glyphColor="glyph-tertiary"
      className="ml-1.5 h-4 min-w-0 rounded-sm px-1 text-2xs font-normal"
    >
      {t("social_media_creator.batch.comingSoon.label")}
    </Badge>
  );
};
