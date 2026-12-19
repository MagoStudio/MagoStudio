import type { ShortChatMessage } from "@schemas/short";

export const isShortChatReplyPending = (
  messages: ShortChatMessage[] | undefined
): boolean => messages?.at(-1)?.status === "PENDING";
