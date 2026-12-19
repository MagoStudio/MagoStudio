import { useSocialMediaCreatorShortChat } from "../useSocialMediaCreatorShortChat";

import { SocialMediaCreatorShortChat } from "./SocialMediaCreatorShortChat";

export const SocialMediaCreatorShortChatSession = () => {
  const shortChat = useSocialMediaCreatorShortChat();

  return <SocialMediaCreatorShortChat shortChat={shortChat} />;
};
