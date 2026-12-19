const SHORT_CHANGE_SIZE_CHECK_MESSAGE_START = "The video's scenes:";
const SHORT_CHANGE_REQUEST_HEADING = "The user's change request:";
const JUDGE_CHANGE_SIZE_FUNCTION = "judge_change_size";
const FUNCTION_CALL_REPLY_START = '{"function_call"';

export const isShortChangeSizeCheckChatMessage = (
  messageContent: string
): boolean => {
  const isCheckRequest =
    messageContent.startsWith(SHORT_CHANGE_SIZE_CHECK_MESSAGE_START) &&
    messageContent.includes(SHORT_CHANGE_REQUEST_HEADING);
  const isCheckReply =
    messageContent.startsWith(FUNCTION_CALL_REPLY_START) &&
    messageContent.includes(JUDGE_CHANGE_SIZE_FUNCTION);
  return isCheckRequest || isCheckReply;
};
