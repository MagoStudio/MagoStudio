import { useState } from "react";

import { SocialMediaCreatorFirstIdea } from "../useSocialMediaCreatorFirstIdeaQuestions";

export const useIdeaKeptUntilShortLoads = ({
  shortId,
  hasShortLoaded,
  hasShortFailedToLoad
}: {
  shortId: string | undefined;
  hasShortLoaded: boolean;
  hasShortFailedToLoad: boolean;
}) => {
  const [ideaBeingCreated, setIdeaBeingCreated] =
    useState<SocialMediaCreatorFirstIdea | null>(null);
  const [createdShortId, setCreatedShortId] = useState<string | null>(null);

  const isCreatedShortTheOpenOne =
    createdShortId !== null && shortId === createdShortId;
  const hasCreatedShortFinishedLoading =
    isCreatedShortTheOpenOne && (hasShortLoaded || hasShortFailedToLoad);
  if (hasCreatedShortFinishedLoading) {
    setIdeaBeingCreated(null);
    setCreatedShortId(null);
  }

  return {
    ideaBeingCreated,
    startCreatingIdea: setIdeaBeingCreated,
    keepIdeaUntilShortLoads: setCreatedShortId,
    stopCreatingIdea: () => setIdeaBeingCreated(null)
  };
};
