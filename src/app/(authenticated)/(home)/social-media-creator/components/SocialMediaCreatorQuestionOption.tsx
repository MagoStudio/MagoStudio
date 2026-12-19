import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import { cn } from "@utils";
import { Button } from "react-aria-components";

import { SocialMediaCreatorQuestionOptionNumber } from "./SocialMediaCreatorQuestionOptionNumber";

type Props = {
  optionNumber: number;
  label: string;
  hint?: string;
  isCurrentAnswer?: boolean;
  isDisabled: boolean;
  onAnswer: () => void;
};

export const SocialMediaCreatorQuestionOption: React.FC<Props> = ({
  optionNumber,
  label,
  hint,
  isCurrentAnswer = false,
  isDisabled,
  onAnswer
}) => (
  <Button
    data-testid="short-chat-question-option"
    data-current-answer={String(isCurrentAnswer)}
    isDisabled={isDisabled}
    onPress={onAnswer}
    className={({ isHovered, isPressed, isFocusVisible }) =>
      cn(
        "flex min-h-9 w-full items-center gap-2.5 rounded-lg border border-element-primary-on-pic/22 py-1.5 pr-3 pl-2 text-left outline-hidden backdrop-blur-md transition-colors",
        isPressed || isCurrentAnswer
          ? "bg-element-primary-on-pic/30"
          : isHovered
            ? "bg-element-primary-on-pic/22"
            : "bg-element-primary-on-pic/14",
        isDisabled ? "cursor-default opacity-50" : "cursor-pointer",
        isFocusVisible && "ring-1 ring-glyph-secondary"
      )
    }
  >
    <SocialMediaCreatorQuestionOptionNumber optionNumber={optionNumber} />
    <span className="flex min-w-0 flex-1 flex-col">
      <Text
        component="span"
        variant="sm"
        color="glyph-primary-on-pic"
        select="none"
      >
        {label}
      </Text>
      {hint && (
        <Text
          component="span"
          variant="xs"
          color="glyph-primary-on-pic"
          select="none"
          className="opacity-80"
        >
          {hint}
        </Text>
      )}
    </span>
    {isCurrentAnswer && (
      <Icon
        iconSet="16"
        iconName="checkmark"
        className="shrink-0 text-glyph-primary-on-pic"
      />
    )}
  </Button>
);
