import { ShortAgentQuestion } from "@domains/socialMediaCreator/utils/readShortAgentQuestion";
import { useTranslation } from "react-i18next";

import { SocialMediaCreatorChatMarkdown } from "./SocialMediaCreatorChatMarkdown";
import { SocialMediaCreatorChatQuestion } from "./SocialMediaCreatorChatQuestion";
import { SocialMediaCreatorQuestionHeading } from "./SocialMediaCreatorQuestionHeading";

type Props = {
  agentQuestion: ShortAgentQuestion;
  isAwaitingAnswer: boolean;
  isDisabled: boolean;
  onAnswer: (answer: string) => void;
  onWriteOwnAnswer: () => void;
};

export const SocialMediaCreatorChatAgentQuestion: React.FC<Props> = ({
  agentQuestion,
  isAwaitingAnswer,
  isDisabled,
  onAnswer,
  onWriteOwnAnswer
}) => {
  const { t } = useTranslation();
  const { messageBeforeQuestion, questionText, answerOptions } = agentQuestion;

  return (
    <div className="flex flex-col gap-3">
      {messageBeforeQuestion && (
        <div>
          <SocialMediaCreatorChatMarkdown markdown={messageBeforeQuestion} />
        </div>
      )}
      {isAwaitingAnswer ? (
        <SocialMediaCreatorChatQuestion
          testId="short-chat-agent-question"
          questionText={questionText}
          options={answerOptions.map((answerOption) => ({
            label: answerOption,
            onAnswer: () => onAnswer(answerOption)
          }))}
          writeOwnWordsLabel={t(
            "social_media_creator.shorts.choiceCard.writeOwnAnswer"
          )}
          isDisabled={isDisabled}
          onWriteOwnWords={onWriteOwnAnswer}
        />
      ) : (
        questionText !== null && (
          <SocialMediaCreatorQuestionHeading questionText={questionText} />
        )
      )}
    </div>
  );
};
