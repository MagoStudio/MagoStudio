import { Text } from "@components/Text";
import { cn } from "@utils";
import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { getChatGlassButtonClassName } from "./getChatGlassButtonClassName";
import { SocialMediaCreatorScriptPagePreview } from "./SocialMediaCreatorScriptPagePreview";

type Props = {
  title: string;
  script: string;
  durationS: number | null;
  onOpen: () => void;
};

export const SocialMediaCreatorChatScriptCard: React.FC<Props> = ({
  title,
  script,
  durationS,
  onOpen
}) => {
  const { t } = useTranslation();
  return (
    <Button
      data-testid="short-chat-script-card"
      className={cn(
        "flex w-80 max-w-full cursor-pointer items-center gap-3 rounded-xl p-2 pr-3 text-left transition-colors outline-hidden data-[focus-visible]:ring-1 data-[focus-visible]:ring-glyph-secondary",
        getChatGlassButtonClassName({ isMainAction: false })
      )}
      onPress={onOpen}
    >
      <SocialMediaCreatorScriptPagePreview script={script} />
      <span className="flex min-w-0 flex-1 flex-col">
        <Text
          component="span"
          variant="md"
          color="glyph-primary"
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
        >
          {title}
        </Text>
        <Text component="span" variant="xs" color="glyph-secondary">
          {durationS
            ? t("social_media_creator.manual.script.cardSubtitle", {
                seconds: durationS
              })
            : t("social_media_creator.manual.script.cardSubtitleNoLength")}
        </Text>
      </span>
      <Text
        component="span"
        variant="sm"
        color="glyph-primary"
        className="shrink-0"
      >
        {t("social_media_creator.manual.script.open")}
      </Text>
    </Button>
  );
};
