import { CreditCoin } from "@components/CreditCoin";
import { GhostButton } from "@components/GhostButton";
import { Text } from "@components/Text";
import { cn } from "@utils";

import { chatButtonSizeClassName } from "./chatButtonSizeClassName";
import { getChatGlassButtonClassName } from "./getChatGlassButtonClassName";

export type SocialMediaCreatorAgentStepPromptAction = {
  label: string;
  testId: string;
  onPress: () => void;
  isActionDisabled?: boolean;
  isActionPending?: boolean;
  credits?: number | null;
};

export type SocialMediaCreatorAgentStepPromptContent = {
  promptId: string;
  text: string;
  actions: SocialMediaCreatorAgentStepPromptAction[];
  autoProceed?: { spendingNote?: string };
};

type Props = {
  prompt: SocialMediaCreatorAgentStepPromptContent;
  isDisabled: boolean;
};

export const SocialMediaCreatorAgentStepPrompt: React.FC<Props> = ({
  prompt,
  isDisabled
}) => {
  const mainAction = prompt.actions.find((action) => !action.isActionDisabled);
  return (
    <div
      data-testid="social-media-creator-agent-step-prompt"
      className="flex flex-col gap-3"
    >
      <Text component="p" variant="md" color="glyph-primary">
        {prompt.text}
      </Text>
      <div className="flex flex-wrap gap-2">
        {prompt.actions.map((action) => (
          <GhostButton
            key={action.testId}
            data-testid={action.testId}
            className={cn(
              chatButtonSizeClassName,
              getChatGlassButtonClassName({
                isMainAction: action === mainAction
              })
            )}
            isDisabled={isDisabled || action.isActionDisabled}
            loading={action.isActionPending}
            onPress={action.onPress}
          >
            <span className="flex items-center gap-1">
              {action.label}
              {typeof action.credits === "number" && (
                <CreditCoin
                  count={action.credits}
                  monochrome
                  className="[&_svg]:mr-0"
                />
              )}
            </span>
          </GhostButton>
        ))}
      </div>
    </div>
  );
};
