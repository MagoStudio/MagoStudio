import { useState } from "react";

export const useShortChatSessionNumber = (shortId: string | undefined) => {
  const [chatSession, setChatSession] = useState({ shortId, sessionNumber: 0 });
  if (chatSession.shortId === shortId) return chatSession.sessionNumber;

  const isFirstIdeaBecomingAShort = chatSession.shortId === undefined;
  const sessionNumber = isFirstIdeaBecomingAShort
    ? chatSession.sessionNumber
    : chatSession.sessionNumber + 1;
  setChatSession({ shortId, sessionNumber });
  return sessionNumber;
};
