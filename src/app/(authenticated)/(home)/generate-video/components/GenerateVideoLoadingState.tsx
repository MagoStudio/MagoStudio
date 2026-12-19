import { LoadingIndicator } from "@components/LoadingIndicator";
import { useTranslation } from "react-i18next";

export const GenerateVideoLoadingState: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div role="status" aria-label={t("status.loading.label")}>
      <LoadingIndicator className="text-glyph-secondary" />
    </div>
  );
};
