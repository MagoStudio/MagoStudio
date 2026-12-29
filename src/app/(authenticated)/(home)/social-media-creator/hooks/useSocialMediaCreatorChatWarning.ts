import { useMountEffect } from "@hooks/useMountEffect";
import { useRef, useState } from "react";

const CHAT_WARNING_VISIBLE_MS = 5000;

export const useSocialMediaCreatorChatWarning = () => {
  const [chatWarningMessage, setChatWarningMessage] = useState<string | null>(
    null
  );
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useMountEffect(() => () => clearTimeout(closeTimer.current));

  const closeChatWarning = () => {
    clearTimeout(closeTimer.current);
    setChatWarningMessage(null);
  };

  const showChatWarning = (warningMessage: string) => {
    clearTimeout(closeTimer.current);
    setChatWarningMessage(warningMessage);
    closeTimer.current = setTimeout(
      () => setChatWarningMessage(null),
      CHAT_WARNING_VISIBLE_MS
    );
  };

  return { chatWarningMessage, showChatWarning, closeChatWarning };
};
