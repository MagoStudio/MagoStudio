import { ShortChatMessage, ShortExport } from "@schemas/short";

import { isShortChangeSizeCheckChatMessage } from "./isShortChangeSizeCheckChatMessage";
import { readShortAgentQuestion } from "./readShortAgentQuestion";

const isShownInChat = ({ content }: ShortChatMessage) =>
  !!content && !isShortChangeSizeCheckChatMessage(content);

const countMessagesSentBeforeVideoTime = (
  shortExport: ShortExport,
  shortChatMessages: ShortChatMessage[]
) => {
  const videoCreatedAt = shortExport.created_at;
  if (videoCreatedAt === null) return 0;
  const videoTime = Date.parse(videoCreatedAt);
  const firstMessageIndexAfterVideo = shortChatMessages.findIndex(
    (message) =>
      message.created_at === null || Date.parse(message.created_at) >= videoTime
  );
  return firstMessageIndexAfterVideo === -1
    ? shortChatMessages.length
    : firstMessageIndexAfterVideo;
};

const countMessagesBeforeVideo = (
  shortExport: ShortExport,
  shortChatMessages: ShortChatMessage[]
) => {
  const anchorMessageIndex = shortChatMessages.findIndex(
    (message) => message.id === shortExport.message_id
  );
  const isAnchorMessageInChat =
    shortExport.message_id !== null && anchorMessageIndex !== -1;
  return isAnchorMessageInChat
    ? anchorMessageIndex + 1
    : countMessagesSentBeforeVideoTime(shortExport, shortChatMessages);
};

export const countShortChangesSentAfterFirstVideo = ({
  shortChatMessages,
  shortExports,
  tryAgainMessageText
}: {
  shortChatMessages: ShortChatMessage[];
  shortExports: ShortExport[];
  tryAgainMessageText: string;
}): number => {
  if (shortExports.length === 0) return 0;
  const messageCountBeforeFirstVideo = Math.min(
    ...shortExports.map((shortExport) =>
      countMessagesBeforeVideo(shortExport, shortChatMessages)
    )
  );
  const shownMessages = shortChatMessages.filter(isShownInChat);
  const shownMessageCountBeforeFirstVideo = shortChatMessages
    .slice(0, messageCountBeforeFirstVideo)
    .filter(isShownInChat).length;

  return shownMessages.filter((message, messageIndex) => {
    const isSentAfterFirstVideo =
      messageIndex >= shownMessageCountBeforeFirstVideo;
    const previousMessage = shownMessages[messageIndex - 1];
    const isAnswerToAgentQuestion =
      previousMessage?.role === "assistant" &&
      readShortAgentQuestion(previousMessage) !== null;
    return (
      message.role === "user" &&
      isSentAfterFirstVideo &&
      !isAnswerToAgentQuestion &&
      message.content !== tryAgainMessageText
    );
  }).length;
};
