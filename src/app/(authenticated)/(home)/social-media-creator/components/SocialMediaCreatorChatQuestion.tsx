import { GhostButton } from "@components/GhostButton";
import { cn } from "@utils";

import { chatButtonSizeClassName } from "./chatButtonSizeClassName";
import { getChatGlassButtonClassName } from "./getChatGlassButtonClassName";
import { SocialMediaCreatorQuestionHeading } from "./SocialMediaCreatorQuestionHeading";
import { SocialMediaCreatorQuestionOption } from "./SocialMediaCreatorQuestionOption";

type ChatQuestionOption = {
  label: string;
  hint?: string;
  isCurrentAnswer?: boolean;
  onAnswer: () => void;
};

type Props = {
  testId: string;
  questionText: string | null;
  picture?: React.ReactNode;
  questionNumber?: number;
  questionCount?: number;
  options: ChatQuestionOption[];
  writeOwnWordsLabel: string;
  isDisabled: boolean;
  onWriteOwnWords: () => void;
  buttonBesideWriteOwnWords?: React.ReactNode;
};

export const SocialMediaCreatorChatQuestion: React.FC<Props> = ({
  testId,
  questionText,
  picture,
  questionNumber,
  questionCount,
  options,
  writeOwnWordsLabel,
  isDisabled,
  onWriteOwnWords,
  buttonBesideWriteOwnWords
}) => (
  <div
    role="group"
    aria-label={questionText ?? undefined}
    data-testid={testId}
    className="flex flex-col gap-2"
  >
    {questionText !== null && (
      <div className="mb-1">
        <SocialMediaCreatorQuestionHeading
          questionText={questionText}
          picture={picture}
          questionNumber={questionNumber}
          questionCount={questionCount}
        />
      </div>
    )}
    {options.map((option, optionIndex) => (
      <SocialMediaCreatorQuestionOption
        key={`${optionIndex}-${option.label}`}
        optionNumber={optionIndex + 1}
        label={option.label}
        hint={option.hint}
        isCurrentAnswer={option.isCurrentAnswer}
        isDisabled={isDisabled}
        onAnswer={option.onAnswer}
      />
    ))}
    <div className="flex flex-wrap gap-2">
      <GhostButton
        data-testid={`${testId}-write-own-words`}
        className={cn(
          chatButtonSizeClassName,
          getChatGlassButtonClassName({ isMainAction: false })
        )}
        isDisabled={isDisabled}
        onPress={onWriteOwnWords}
      >
        {writeOwnWordsLabel}
      </GhostButton>
      {buttonBesideWriteOwnWords}
    </div>
  </div>
);
