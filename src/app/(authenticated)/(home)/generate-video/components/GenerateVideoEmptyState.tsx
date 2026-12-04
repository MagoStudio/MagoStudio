import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

export const GenerateVideoEmptyState: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Text
      component="p"
      variant="sm"
      color="glyph-secondary"
      align="center"
      className="max-w-80 px-6"
    >
      {t("generate_video_page.empty_state.description")}
    </Text>
  );
};
