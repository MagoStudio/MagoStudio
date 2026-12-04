import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

type Props = {
  testId: string;
};

export const VersionNewTag: React.FC<Props> = ({ testId }) => {
  const { t } = useTranslation();

  return (
    <Text
      variant="2xs"
      className="pointer-events-none rounded bg-element-warning px-1"
      color="glyph-invert-main"
      data-testid={testId}
    >
      {t("script_project.version_new_badge.label")}
    </Text>
  );
};
