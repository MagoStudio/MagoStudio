export type ShortChatMessageInOrder = {
  messageId: string;
  isShownInChat: boolean;
};

export type ShortResultPlacedInChat<ShortResult> = {
  shortResult: ShortResult;
  afterDisplayedMessageCount: number;
};

const buildDisplayedMessageCountByChatMessageId = ({
  chatMessagesInOrder,
  afterFirstIdeaDisplayedMessageCount
}: {
  chatMessagesInOrder: ShortChatMessageInOrder[];
  afterFirstIdeaDisplayedMessageCount: number;
}) => {
  const displayedMessageCountByChatMessageId = new Map<string, number>();
  let latestDisplayedMessageCount = afterFirstIdeaDisplayedMessageCount;
  for (const chatMessage of chatMessagesInOrder) {
    if (chatMessage.isShownInChat) latestDisplayedMessageCount += 1;
    displayedMessageCountByChatMessageId.set(
      chatMessage.messageId,
      latestDisplayedMessageCount
    );
  }
  return { displayedMessageCountByChatMessageId, latestDisplayedMessageCount };
};

export const placeShortResultsInChat = <
  ShortResult extends { message_id: string | null }
>({
  shortResults,
  chatMessagesInOrder,
  afterFirstIdeaDisplayedMessageCount
}: {
  shortResults: ShortResult[];
  chatMessagesInOrder: ShortChatMessageInOrder[];
  afterFirstIdeaDisplayedMessageCount: number;
}): ShortResultPlacedInChat<ShortResult>[] => {
  const { displayedMessageCountByChatMessageId, latestDisplayedMessageCount } =
    buildDisplayedMessageCountByChatMessageId({
      chatMessagesInOrder,
      afterFirstIdeaDisplayedMessageCount
    });
  return shortResults.map((shortResult) => {
    if (shortResult.message_id === null)
      return {
        shortResult,
        afterDisplayedMessageCount: afterFirstIdeaDisplayedMessageCount
      };
    return {
      shortResult,
      afterDisplayedMessageCount:
        displayedMessageCountByChatMessageId.get(shortResult.message_id) ??
        latestDisplayedMessageCount
    };
  });
};
