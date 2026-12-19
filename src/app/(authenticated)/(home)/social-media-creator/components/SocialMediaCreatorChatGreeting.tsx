import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

export const SocialMediaCreatorChatGreeting = () => {
  const { t } = useTranslation();

  return (
    <Text
      component="p"
      variant="xl"
      color="glyph-primary"
      className="font-instrumentSerif text-[29px] leading-[38px]"
    >
      {t("social_media_creator.batch.greeting.label")}
    </Text>
  );
};
