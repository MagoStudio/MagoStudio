import { Icon } from "@components/Icon";
import { MainButton } from "@components/MainButton";
import { useCreateGenerateVideoShot } from "@home/generate-video/hooks/useCreateGenerateVideoShot";
import { useTranslation } from "react-i18next";

export const ShotsPanelNewShotButton: React.FC = () => {
  const { t } = useTranslation();
  const { createGenerateVideoShot, isCreateGenerateVideoShotDisabled } =
    useCreateGenerateVideoShot();

  return (
    <MainButton
      size="md"
      startIcon={<Icon iconSet="16" iconName="plus" className="h-4 w-4" />}
      onPress={() => void createGenerateVideoShot()}
      isDisabled={isCreateGenerateVideoShotDisabled}
    >
      {t("generate_video_page.new_shot.label")}
    </MainButton>
  );
};
