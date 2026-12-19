import { useTranslation } from "react-i18next";

import { SocialMediaCreatorQuestionOption } from "./SocialMediaCreatorQuestionOption";
import { SocialMediaCreatorQuestionTypedAnswer } from "./SocialMediaCreatorQuestionTypedAnswer";

type Props = {
  answerOptions: string[];
  customAnswerLabel: string | null;
  isDisabled: boolean;
  onAnswer: (answer: string) => void;
};

export const SocialMediaCreatorChatChoiceCard: React.FC<Props> = ({
  answerOptions,
  customAnswerLabel,
  isDisabled,
  onAnswer
}) => {
  const { t } = useTranslation();

  return (
    <div
      role="group"
      aria-label={t("social_media_creator.shorts.choiceCard.label")}
      data-testid="short-chat-choice-card"
      className="flex flex-col gap-2"
    >
      {answerOptions.map((answerOption, optionIndex) => (
        <SocialMediaCreatorQuestionOption
          key={`${optionIndex}-${answerOption}`}
          optionNumber={optionIndex + 1}
          label={answerOption}
          isDisabled={isDisabled}
          onAnswer={() => onAnswer(answerOption)}
        />
      ))}
      {customAnswerLabel !== null && (
        <SocialMediaCreatorQuestionTypedAnswer
          optionNumber={answerOptions.length + 1}
          label={customAnswerLabel}
          isDisabled={isDisabled}
          onAnswer={onAnswer}
        />
      )}
    </div>
  );
};
