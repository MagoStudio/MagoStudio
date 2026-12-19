import type { ShortChatMessage } from "@schemas/short";

import { isShortChatReplyPending } from "./isShortChatReplyPending";

export const hasShortChatReplySettled = (
  previousMessages: ShortChatMessage[] | undefined,
  nextMessages: ShortChatMessage[]
): boolean =>
  isShortChatReplyPending(previousMessages) &&
  !isShortChatReplyPending(nextMessages);
