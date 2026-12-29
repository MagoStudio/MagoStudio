import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useChatScrollFollowingNewestContent } from "./useChatScrollFollowingNewestContent";

const CHAT_HEIGHT_PX = 1000;
const VISIBLE_HEIGHT_PX = 400;
const CHAT_END_SCROLL_TOP_PX = CHAT_HEIGHT_PX - VISIBLE_HEIGHT_PX;

const Chat: React.FC<{
  newestMessageSignature: string;
  agentStatusSignature?: string;
}> = ({ newestMessageSignature, agentStatusSignature = "" }) => {
  const {
    chatScrollAreaRef,
    chatEndRef,
    areNewMessagesBelow,
    followNewestContentAgain,
    goToNewMessages
  } = useChatScrollFollowingNewestContent({
    newestMessageSignature,
    agentStatusSignature
  });
  return (
    <div ref={chatScrollAreaRef} data-testid="chat">
      <div ref={chatEndRef} />
      <button onClick={followNewestContentAgain}>Send</button>
      {areNewMessagesBelow && (
        <button onClick={goToNewMessages}>New messages</button>
      )}
    </div>
  );
};

const scrollChatTo = (scrollTop: number) => {
  const chat = screen.getByTestId("chat");
  Object.defineProperties(chat, {
    scrollHeight: { value: CHAT_HEIGHT_PX, configurable: true },
    clientHeight: { value: VISIBLE_HEIGHT_PX, configurable: true }
  });
  chat.scrollTop = scrollTop;
  fireEvent.scroll(chat);
};

describe("useChatScrollFollowingNewestContent", () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  it("follows new content while the user is at the end of the chat", () => {
    const { rerender } = render(<Chat newestMessageSignature="story" />);
    scrollChatTo(CHAT_END_SCROLL_TOP_PX);
    scrollIntoView.mockClear();

    rerender(<Chat newestMessageSignature="script" />);

    expect(scrollIntoView).toHaveBeenCalledOnce();
  });

  it("stays where the user is after they scrolled up", () => {
    const { rerender } = render(<Chat newestMessageSignature="story" />);
    scrollChatTo(CHAT_END_SCROLL_TOP_PX);
    scrollChatTo(200);
    scrollIntoView.mockClear();

    rerender(<Chat newestMessageSignature="script" />);

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("follows again once the user scrolled back to the end", () => {
    const { rerender } = render(<Chat newestMessageSignature="story" />);
    scrollChatTo(CHAT_END_SCROLL_TOP_PX);
    scrollChatTo(200);
    scrollChatTo(CHAT_END_SCROLL_TOP_PX);
    scrollIntoView.mockClear();

    rerender(<Chat newestMessageSignature="script" />);

    expect(scrollIntoView).toHaveBeenCalledOnce();
  });

  it("goes to the end when the user sends a message from higher up", () => {
    const { rerender } = render(<Chat newestMessageSignature="story" />);
    scrollChatTo(CHAT_END_SCROLL_TOP_PX);
    scrollChatTo(200);
    scrollIntoView.mockClear();

    fireEvent.click(screen.getByText("Send"));
    rerender(<Chat newestMessageSignature="user message" />);

    expect(scrollIntoView).toHaveBeenCalledOnce();
  });

  it("says that new messages are below only when the user is higher up", () => {
    const { rerender } = render(<Chat newestMessageSignature="story" />);
    scrollChatTo(CHAT_END_SCROLL_TOP_PX);
    rerender(<Chat newestMessageSignature="script" />);
    expect(screen.queryByText("New messages")).toBeNull();

    scrollChatTo(200);
    expect(screen.queryByText("New messages")).toBeNull();

    rerender(
      <Chat newestMessageSignature="script" agentStatusSignature="thinking" />
    );
    expect(screen.queryByText("New messages")).toBeNull();

    rerender(<Chat newestMessageSignature="video" />);
    expect(screen.getByText("New messages")).toBeTruthy();
  });

  it("goes to the new messages and hides the button when it is pressed", () => {
    const { rerender } = render(<Chat newestMessageSignature="story" />);
    scrollChatTo(CHAT_END_SCROLL_TOP_PX);
    scrollChatTo(200);
    rerender(<Chat newestMessageSignature="video" />);
    scrollIntoView.mockClear();

    fireEvent.click(screen.getByText("New messages"));

    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(screen.queryByText("New messages")).toBeNull();
  });
});
