import { GhostButton } from "@components/GhostButton";
import { Icon } from "@components/Icon";
import { cn } from "@utils";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { chatButtonSizeClassName } from "./chatButtonSizeClassName";
import { getChatGlassButtonClassName } from "./getChatGlassButtonClassName";
import { SocialMediaCreatorQuestionOptionNumber } from "./SocialMediaCreatorQuestionOptionNumber";

type Props = {
  optionNumber: number;
  label: string;
  isDisabled: boolean;
  onAnswer: (answer: string) => void;
};

export const SocialMediaCreatorQuestionTypedAnswer: React.FC<Props> = ({
  optionNumber,
  label,
  isDisabled,
  onAnswer
}) => {
  const { t } = useTranslation();
  const [draftAnswer, setDraftAnswer] = useState("");
  const typedAnswer = draftAnswer.trim();
  const canSendTypedAnswer = typedAnswer !== "" && !isDisabled;
  const sendTypedAnswer = () => {
    if (canSendTypedAnswer) onAnswer(typedAnswer);
  };

  return (
    <>
      <label
        className={cn(
          "flex min-h-9 items-start gap-2.5 rounded-lg border border-element-primary-on-pic/22 bg-element-primary-on-pic/14 py-1.5 pr-3 pl-2 backdrop-blur-md transition-colors focus-within:border-element-primary-on-pic/70 focus-within:bg-element-primary-on-pic/22",
          isDisabled
            ? "opacity-50"
            : "cursor-text hover:bg-element-primary-on-pic/22"
        )}
      >
        <SocialMediaCreatorQuestionOptionNumber optionNumber={optionNumber} />
        <textarea
          data-testid="short-chat-choice-custom-answer"
          aria-label={label}
          placeholder={t(
            "social_media_creator.shorts.choiceCard.typedAnswerPlaceholder"
          )}
          value={draftAnswer}
          disabled={isDisabled}
          rows={1}
          className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none bg-transparent text-sm text-glyph-primary-on-pic outline-hidden placeholder:text-glyph-primary-on-pic/60"
          onChange={(event) => setDraftAnswer(event.target.value)}
          onKeyDown={(event) => {
            const isSendKey = event.key === "Enter" && !event.shiftKey;
            if (!isSendKey) return;
            event.preventDefault();
            sendTypedAnswer();
          }}
        />
      </label>
      <div className="flex justify-end">
        <GhostButton
          data-testid="short-chat-choice-send"
          className={cn(
            chatButtonSizeClassName,
            getChatGlassButtonClassName({ isMainAction: true })
          )}
          endIcon={<Icon iconSet="16" iconName="return" />}
          isDisabled={!canSendTypedAnswer}
          onPress={sendTypedAnswer}
        >
          {t("social_media_creator.batch.send.label")}
        </GhostButton>
      </div>
    </>
  );
};
