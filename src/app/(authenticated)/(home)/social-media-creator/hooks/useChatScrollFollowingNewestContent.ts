import { useEffect, useRef, useState } from "react";
import { useEventListener } from "usehooks-ts";

const DISTANCE_STILL_COUNTED_AS_CHAT_END_PX = 48;

export const useChatScrollFollowingNewestContent = ({
  newestMessageSignature,
  agentStatusSignature
}: {
  newestMessageSignature: string;
  agentStatusSignature: string;
}) => {
  const chatScrollAreaRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const previousScrollTopRef = useRef(0);
  const isUserReadingEarlierMessagesRef = useRef(false);
  const [messageSignatureWhenScrolledUp, setMessageSignatureWhenScrolledUp] =
    useState<string | null>(null);
  const areNewMessagesBelow =
    messageSignatureWhenScrolledUp !== null &&
    messageSignatureWhenScrolledUp !== newestMessageSignature;

  const followNewestContentAgain = () => {
    isUserReadingEarlierMessagesRef.current = false;
    setMessageSignatureWhenScrolledUp(null);
  };
  const scrollToChatEnd = () =>
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });

  useEventListener(
    "scroll",
    () => {
      const chatScrollArea = chatScrollAreaRef.current;
      if (!chatScrollArea) return;
      const { scrollTop, scrollHeight, clientHeight } = chatScrollArea;
      const isAtChatEnd =
        scrollHeight - clientHeight - scrollTop <=
        DISTANCE_STILL_COUNTED_AS_CHAT_END_PX;
      const hasScrolledUp = scrollTop < previousScrollTopRef.current;
      previousScrollTopRef.current = scrollTop;
      if (isAtChatEnd) {
        followNewestContentAgain();
        return;
      }
      if (!hasScrolledUp || isUserReadingEarlierMessagesRef.current) return;
      isUserReadingEarlierMessagesRef.current = true;
      setMessageSignatureWhenScrolledUp(newestMessageSignature);
    },
    chatScrollAreaRef as React.RefObject<HTMLDivElement>
  );

  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: the newest message only exists in the DOM after it renders, so the scroll position has to be set afterwards
  useEffect(() => {
    if (isUserReadingEarlierMessagesRef.current) return;
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [newestMessageSignature, agentStatusSignature]);

  return {
    chatScrollAreaRef,
    chatEndRef,
    areNewMessagesBelow,
    followNewestContentAgain,
    goToNewMessages: () => {
      followNewestContentAgain();
      scrollToChatEnd();
    }
  };
};
