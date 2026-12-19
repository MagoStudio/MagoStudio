import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";

const QUESTION_MARKDOWN_ELEMENTS = ["p", "em", "strong"];

const questionMarkdownComponents = {
  p: ({ children }: { children?: React.ReactNode }) => (
    <Text component="p" variant="md" weight="semibold" color="inherit">
      {children}
    </Text>
  ),
  em: ({ children }: { children?: React.ReactNode }) => (
    <Text
      component="span"
      variant="md"
      weight="semibold"
      color="inherit"
      className="italic"
    >
      {children}
    </Text>
  )
};

type Props = {
  questionText: string;
  picture?: React.ReactNode;
  questionNumber?: number;
  questionCount?: number;
};

export const SocialMediaCreatorQuestionHeading: React.FC<Props> = ({
  questionText,
  picture,
  questionNumber = 1,
  questionCount = 1
}) => {
  const { t } = useTranslation();
  const hasSeveralQuestions = questionCount > 1;

  return (
    <div className="flex items-center gap-3">
      {picture}
      <Text
        component="div"
        variant="md"
        weight="semibold"
        color="glyph-primary"
        className="min-w-0 flex-1"
      >
        <ReactMarkdown
          allowedElements={QUESTION_MARKDOWN_ELEMENTS}
          unwrapDisallowed
          components={questionMarkdownComponents}
        >
          {questionText}
        </ReactMarkdown>
      </Text>
      {hasSeveralQuestions && (
        <Text
          component="span"
          variant="sm"
          color="glyph-secondary"
          className="shrink-0"
        >
          {t("social_media_creator.manual.images.questionCounter", {
            number: questionNumber,
            total: questionCount
          })}
        </Text>
      )}
    </div>
  );
};
