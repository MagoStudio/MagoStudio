import { GhostButton } from "@components/GhostButton";
import { Text } from "@components/Text";
import { Textarea } from "@components/Textarea";
import { cn } from "@utils";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { chatButtonSizeClassName } from "./chatButtonSizeClassName";
import { getChatGlassButtonClassName } from "./getChatGlassButtonClassName";

type Props = {
  onChooseOwnGenre: (genre: string) => void;
};

export const SocialMediaCreatorOwnGenreField: React.FC<Props> = ({
  onChooseOwnGenre
}) => {
  const { t } = useTranslation();
  const ownGenreLabel = t("social_media_creator.genreQuestion.ownGenreOption");
  const [ownGenre, setOwnGenre] = useState("");
  const typedOwnGenre = ownGenre.trim();
  const chooseTypedOwnGenre = () => {
    if (typedOwnGenre) onChooseOwnGenre(typedOwnGenre);
  };

  return (
    <div
      data-testid="batch-chat-own-genre-field"
      className="flex flex-col gap-1.5"
    >
      <Text component="span" variant="xs" color="glyph-primary">
        {ownGenreLabel}
      </Text>
      <Textarea
        aria-label={ownGenreLabel}
        data-testid="batch-chat-own-genre-input"
        placeholder={t(
          "social_media_creator.genreQuestion.ownGenrePlaceholder"
        )}
        value={ownGenre}
        autoResize
        rows={1}
        onChange={(event) => setOwnGenre(event.target.value)}
        onKeyDown={(event) => {
          const isSubmitKey = event.key === "Enter" && !event.shiftKey;
          if (!isSubmitKey) return;
          event.preventDefault();
          chooseTypedOwnGenre();
        }}
      />
      <div className="flex">
        <GhostButton
          data-testid="batch-chat-own-genre-send"
          className={cn(
            chatButtonSizeClassName,
            getChatGlassButtonClassName({ isMainAction: true })
          )}
          isDisabled={!typedOwnGenre}
          onPress={chooseTypedOwnGenre}
        >
          {t("social_media_creator.batch.send.label")}
        </GhostButton>
      </div>
    </div>
  );
};
