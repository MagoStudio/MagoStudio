import { AgentActivityInHistory } from "@domains/socialMediaCreator/utils/recordAgentActivityInHistory";
import { splitShortActivitiesByGate } from "@domains/socialMediaCreator/utils/splitShortActivitiesByGate";

import { ShortGateAnswer } from "../useShortGateAnswers";

import { SocialMediaCreatorChatActivityHistory } from "./SocialMediaCreatorChatActivityHistory";
import { SocialMediaCreatorChatGateAnswers } from "./SocialMediaCreatorChatGateAnswers";

type Props = {
  finishedActivities: AgentActivityInHistory[];
  gateAnswers: ShortGateAnswer[];
  storyCards: React.ReactNode;
  scriptCard: React.ReactNode;
  castCards: React.ReactNode;
};

export const SocialMediaCreatorManualShortSteps: React.FC<Props> = ({
  finishedActivities,
  gateAnswers,
  storyCards,
  scriptCard,
  castCards
}) => {
  const {
    storyActivities,
    scriptActivities,
    pictureActivities,
    videoActivities
  } = splitShortActivitiesByGate(finishedActivities);
  return (
    <>
      <SocialMediaCreatorChatActivityHistory
        finishedActivities={storyActivities}
      />
      {storyCards}
      <SocialMediaCreatorChatGateAnswers
        gate="story"
        gateAnswers={gateAnswers}
      />
      <SocialMediaCreatorChatActivityHistory
        finishedActivities={scriptActivities}
      />
      {scriptCard}
      <SocialMediaCreatorChatGateAnswers
        gate="script"
        gateAnswers={gateAnswers}
      />
      <SocialMediaCreatorChatActivityHistory
        finishedActivities={pictureActivities}
      />
      {castCards}
      <SocialMediaCreatorChatGateAnswers
        gate="assets"
        gateAnswers={gateAnswers}
      />
      <SocialMediaCreatorChatActivityHistory
        finishedActivities={videoActivities}
      />
    </>
  );
};
