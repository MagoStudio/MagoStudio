import { Switcher } from "@components/Switcher";
import { Text } from "@components/Text";
import { ShortMode } from "@schemas/short";
import { useTranslation } from "react-i18next";

type Props = {
  shortMode: ShortMode;
  onChooseShortMode: (shortMode: ShortMode) => void;
};

export const SocialMediaCreatorShortModeSwitcher: React.FC<Props> = ({
  shortMode,
  onChooseShortMode
}) => {
  const { t } = useTranslation();
  return (
    <div
      data-testid="short-mode-switcher"
      data-short-mode={shortMode}
      className="flex items-center justify-end gap-1"
    >
      <Text
        component="span"
        variant="2xs"
        color="glyph-primary"
        className="px-1 opacity-60"
      >
        {t(`social_media_creator.manual.mode.${shortMode}.description`)}
      </Text>
      <Switcher<ShortMode>
        ariaLabel={t("social_media_creator.manual.mode.ariaLabel")}
        containerClassName="flex shrink-0 rounded-full p-px border-element-primary-on-pic/22 bg-element-primary-on-pic/14 backdrop-blur-md"
        className="h-5 rounded-full px-2 py-0 text-2xs text-glyph-primary-on-pic/60 data-[hovered]:text-glyph-primary-on-pic"
        selectedOptionClassName="bg-element-primary-on-pic/30 text-glyph-primary-on-pic"
        options={[
          {
            value: "manual",
            label: t("social_media_creator.manual.mode.manual.label")
          },
          {
            value: "auto",
            label: t("social_media_creator.manual.mode.auto.label")
          }
        ]}
        isOptionSelected={(option) => option.value === shortMode}
        onOptionClick={(option) => onChooseShortMode(option.value)}
      />
    </div>
  );
};
