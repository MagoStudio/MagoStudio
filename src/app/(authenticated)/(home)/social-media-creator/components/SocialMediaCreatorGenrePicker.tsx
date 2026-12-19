import { GhostButton } from "@components/GhostButton";
import { Text } from "@components/Text";
import { DEMO_GENRE_OPTIONS } from "@domains/socialMediaCreator/demoGenreOptions";
import { cn } from "@utils";
import { useTranslation } from "react-i18next";

import { chatButtonSizeClassName } from "./chatButtonSizeClassName";
import { getChatGlassButtonClassName } from "./getChatGlassButtonClassName";

type Props = {
  onChooseGenre: (genreLabel: string) => void;
};

export const SocialMediaCreatorGenrePicker: React.FC<Props> = ({
  onChooseGenre
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-3">
      <div
        data-testid="batch-chat-genre-picker"
        className="grid grid-cols-3 gap-2"
      >
        {DEMO_GENRE_OPTIONS.map(({ genreKey, imageSrc }) => {
          const genreLabel = t(
            `social_media_creator.genreQuestion.genres.${genreKey}`
          );
          return (
            <button
              key={genreKey}
              type="button"
              data-testid={`batch-chat-genre-${genreKey}`}
              onClick={() => onChooseGenre(genreLabel)}
              className="group flex flex-col gap-1.5 text-left"
            >
              <img
                src={imageSrc}
                alt={genreLabel}
                className="aspect-square w-full rounded-lg border border-glyph-invert-main object-cover transition-colors group-hover:border-glyph-stroke-2"
              />
              <Text component="span" variant="xs" color="glyph-primary">
                {genreLabel}
              </Text>
            </button>
          );
        })}
      </div>
      <div className="flex">
        <GhostButton
          data-testid="batch-chat-genre-choose-for-me"
          className={cn(
            chatButtonSizeClassName,
            getChatGlassButtonClassName({ isMainAction: true })
          )}
          onPress={() =>
            onChooseGenre(t("social_media_creator.genreQuestion.chooseForMe"))
          }
        >
          {t("social_media_creator.genreQuestion.chooseForMe")}
        </GhostButton>
      </div>
    </div>
  );
};
