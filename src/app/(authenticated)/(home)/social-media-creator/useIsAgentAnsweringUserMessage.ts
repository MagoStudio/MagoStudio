import { useState } from "react";

export const useIsAgentAnsweringUserMessage = ({
  isUserMessageBeingSent,
  isAgentReplyPending,
  shortUpdatedAt,
  hasLatestShortCheckFailed
}: {
  isUserMessageBeingSent: boolean;
  isAgentReplyPending: boolean;
  shortUpdatedAt: number;
  hasLatestShortCheckFailed: boolean;
}) => {
  const [shortUpdatedAtDuringReply, setShortUpdatedAtDuringReply] = useState<
    number | null
  >(null);
  if (isAgentReplyPending && shortUpdatedAtDuringReply !== shortUpdatedAt)
    setShortUpdatedAtDuringReply(shortUpdatedAt);

  const isShortStillFromBeforeTheReply =
    shortUpdatedAtDuringReply === shortUpdatedAt && !hasLatestShortCheckFailed;

  return (
    isUserMessageBeingSent ||
    isAgentReplyPending ||
    isShortStillFromBeforeTheReply
  );
};
