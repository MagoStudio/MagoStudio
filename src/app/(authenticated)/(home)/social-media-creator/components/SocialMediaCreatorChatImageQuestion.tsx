import { SHORT_IMAGE_JOBS, ShortImageJob } from "@schemas/short";
import { useTranslation } from "react-i18next";

import { SocialMediaCreatorChatQuestion } from "./SocialMediaCreatorChatQuestion";

type Props = {
  currentJob: ShortImageJob;
  questionNumber: number;
  questionCount: number;
  picture: React.ReactNode;
  isDisabled: boolean;
  describeJob: (job: ShortImageJob) => string;
  onAnswer: (job: ShortImageJob) => void;
  onWriteInstructions: () => void;
};

export const SocialMediaCreatorChatImageQuestion: React.FC<Props> = ({
  currentJob,
  questionNumber,
  questionCount,
  picture,
  isDisabled,
  describeJob,
  onAnswer,
  onWriteInstructions
}) => {
  const { t } = useTranslation();

  return (
    <SocialMediaCreatorChatQuestion
      testId="short-chat-image-question"
      questionText={t("social_media_creator.manual.images.question")}
      picture={picture}
      questionNumber={questionNumber}
      questionCount={questionCount}
      options={SHORT_IMAGE_JOBS.map((job) => ({
        label: describeJob(job),
        hint: t(`social_media_creator.manual.images.jobHint.${job}`),
        isCurrentAnswer: job === currentJob,
        onAnswer: () => onAnswer(job)
      }))}
      writeOwnWordsLabel={t(
        "social_media_creator.manual.images.writeInstructions"
      )}
      isDisabled={isDisabled}
      onWriteOwnWords={onWriteInstructions}
    />
  );
};
