import { Short, ShortChatMessage } from "@schemas/short";

export const didLatestShortChangeAskForNewAssets = ({
  chatMessages,
  castMembers
}: {
  chatMessages: Pick<ShortChatMessage, "role" | "cards">[];
  castMembers: Pick<Short["cast"][number], "token" | "asset_id">[];
}) => {
  const latestUserMessageIndex = chatMessages.findLastIndex(
    (message) => message.role === "user"
  );
  const agentRepliesToLatestUserMessage = chatMessages
    .slice(latestUserMessageIndex + 1)
    .filter((message) => message.role === "assistant");
  const changeCardsByMessage = agentRepliesToLatestUserMessage.map((message) =>
    (message.cards ?? []).filter((card) => card.change !== "show")
  );
  const latestChangeCards = changeCardsByMessage.findLast(
    (changeCards) => changeCards.length > 0
  );
  return (latestChangeCards ?? []).some((card) => {
    if (card.type !== "asset") return false;
    const castMember = castMembers.find(
      (member) => member.token === card.token
    );
    if (!castMember) return false;
    const isPictureStillTheOneFromBefore =
      (castMember.asset_id ?? null) === (card.before_asset_id ?? null);
    return isPictureStillTheOneFromBefore;
  });
};
