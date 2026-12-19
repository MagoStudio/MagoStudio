import type { ShortChatMessage } from "@schemas/short";

import { isShortChatReplyPending } from "./isShortChatReplyPending";

export const SHORT_CHAT_POLL_INTERVAL_MS = 2000;

export const resolveShortChatPollIntervalMs = ({
  messages,
  isShortPipelineRunning
}: {
  messages: ShortChatMessage[] | undefined;
  isShortPipelineRunning: boolean;
}): number | false =>
  isShortChatReplyPending(messages) || isShortPipelineRunning
    ? SHORT_CHAT_POLL_INTERVAL_MS
    : false;
