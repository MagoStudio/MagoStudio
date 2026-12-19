import { Icon } from "@components/Icon";
import { useCreateGenerateVideoShot } from "@home/generate-video/hooks/useCreateGenerateVideoShot";
import { Button as AriaButton } from "react-aria-components/Button";
import { useTranslation } from "react-i18next";

export const NavbarNewShotButton: React.FC = () => {
  const { t } = useTranslation();
  const { createGenerateVideoShot, isCreateGenerateVideoShotDisabled } =
    useCreateGenerateVideoShot();

  return (
    <AriaButton
      type="button"
      aria-label={t("generate_video_page.new_shot.label")}
      onPress={() => void createGenerateVideoShot()}
      isDisabled={isCreateGenerateVideoShotDisabled}
      className="shrink-0 size-6 flex items-center justify-center rounded bg-element-primary text-glyph-secondary cursor-pointer transition-colors outline-hidden data-[hovered]:text-glyph-primary data-[disabled]:cursor-default data-[disabled]:opacity-50"
    >
      <Icon iconSet="16" iconName="plus" className="h-4 w-4" />
    </AriaButton>
  );
};
