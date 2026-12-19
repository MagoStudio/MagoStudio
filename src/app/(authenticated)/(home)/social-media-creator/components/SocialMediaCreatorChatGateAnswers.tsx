import { ShortGate } from "@schemas/short";
import { formatCreditCount } from "@utils/formatCreditCount";
import { useTranslation } from "react-i18next";

import { ShortGateAnswer } from "../useShortGateAnswers";

import { SocialMediaCreatorChatUserBubble } from "./SocialMediaCreatorChatUserBubble";

type Props = {
  gate: ShortGate;
  gateAnswers: ShortGateAnswer[];
};

export const SocialMediaCreatorChatGateAnswers: React.FC<Props> = ({
  gate,
  gateAnswers
}) => {
  const { t } = useTranslation();
  const goAheadLabel = t(`social_media_creator.manual.goAhead.${gate}`);
  return gateAnswers
    .filter((gateAnswer) => gateAnswer.gate === gate)
    .map((gateAnswer) => (
      <div
        key={`${gate}-${gateAnswer.afterDisplayedMessageCount}`}
        data-testid={`short-chat-gate-answer-${gate}`}
      >
        <SocialMediaCreatorChatUserBubble
          text={
            gateAnswer.credits > 0
              ? t("social_media_creator.manual.goAheadWithCredits", {
                  goAhead: goAheadLabel,
                  count: gateAnswer.credits,
                  credits: formatCreditCount(gateAnswer.credits)
                })
              : goAheadLabel
          }
          images={[]}
        />
      </div>
    ));
};
