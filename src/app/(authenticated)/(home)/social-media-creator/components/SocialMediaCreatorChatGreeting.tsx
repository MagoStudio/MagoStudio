import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

export const SocialMediaCreatorChatGreeting = () => {
  const { t } = useTranslation();

  return (
    <Text
      component="p"
      variant="xl"
      color="glyph-primary"
      className="mb-5 font-instrumentSerif text-[29px] leading-[27px] md:text-[44px] md:leading-[41px]"
    >
      {t("social_media_creator.batch.greeting.label")}
    </Text>
  );
};
