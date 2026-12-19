import { GhostButton } from "@components/GhostButton";
import { Text } from "@components/Text";
import { isUploadExampleImagesChoice } from "@domains/socialMediaCreator/utils/hasUserChosenToUploadExampleImages";
import { ScriptChatReplyChoice } from "@schemas/scriptProject";

import { ComingSoonBadge } from "./ComingSoonBadge";

type Props = {
  choices: ScriptChatReplyChoice[];
  isDisabled: boolean;
  onChoose: (chosenAnswer: string) => void;
};

export const SocialMediaCreatorChatChoices: React.FC<Props> = ({
  choices,
  isDisabled,
  onChoose
}) => (
  <div data-testid="batch-chat-choices" className="flex flex-col gap-3">
    {choices.map((choice) => (
      <div key={choice.question} className="flex flex-col gap-1.5">
        <Text component="span" variant="xs" color="glyph-primary">
          {choice.question}
        </Text>
        <div className="flex flex-wrap gap-2">
          {choice.options.map((option) => {
            const isOptionComingSoon = isUploadExampleImagesChoice(option);
            return (
              <GhostButton
                key={option}
                data-testid="batch-chat-choice"
                colorScheme="white"
                isDisabled={isDisabled || isOptionComingSoon}
                onPress={() => onChoose(`${choice.question}: ${option}`)}
              >
                {option}
                {isOptionComingSoon && <ComingSoonBadge />}
              </GhostButton>
            );
          })}
        </div>
      </div>
    ))}
  </div>
);
