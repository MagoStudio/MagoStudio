import { GhostButton } from "@components/GhostButton";
import { Text } from "@components/Text";
import { ShortGate } from "@schemas/short";
import { useTranslation } from "react-i18next";

import { getChatGlassButtonClassName } from "./getChatGlassButtonClassName";
import { SocialMediaCreatorAgentStepPrompt } from "./SocialMediaCreatorAgentStepPrompt";

type Props = {
  gate: ShortGate;
  estimatedCredits: number;
  examples: string[];
  isDisabled: boolean;
  isGoingAhead: boolean;
  onGoAhead: () => void;
  onPickExample: (example: string) => void;
};

export const SocialMediaCreatorGateQuestion: React.FC<Props> = ({
  gate,
  estimatedCredits,
  examples,
  isDisabled,
  isGoingAhead,
  onGoAhead,
  onPickExample
}) => {
  const { t } = useTranslation();

  return (
    <div data-testid="short-chat-gate-question" className="flex flex-col gap-5">
      <SocialMediaCreatorAgentStepPrompt
        prompt={{
          promptId: `gate-${gate}`,
          text: t(`social_media_creator.manual.gateQuestion.${gate}`),
          actions: [
            {
              label: t(`social_media_creator.manual.goAhead.${gate}`),
              testId: "short-chat-gate-go-ahead",
              credits: estimatedCredits > 0 ? estimatedCredits : null,
              isActionPending: isGoingAhead,
              onPress: onGoAhead
            }
          ]
        }}
        isDisabled={isDisabled}
      />
      <div className="flex flex-col gap-3">
        <Text component="p" variant="md" color="glyph-primary">
          {t("social_media_creator.manual.changeSuggestion")}
        </Text>
        <div className="flex flex-wrap gap-2">
          {examples.map((example) => (
            <GhostButton
              key={example}
              data-testid="short-chat-gate-example"
              className={getChatGlassButtonClassName({ isMainAction: false })}
              isDisabled={isDisabled}
              onPress={() => onPickExample(example)}
            >
              {example}
            </GhostButton>
          ))}
        </div>
      </div>
    </div>
  );
};
