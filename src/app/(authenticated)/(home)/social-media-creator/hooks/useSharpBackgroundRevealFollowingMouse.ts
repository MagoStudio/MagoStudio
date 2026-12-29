import { isElementDrawingPageContent } from "@home/social-media-creator/utils/isElementDrawingPageContent";
import { type RefObject, useRef } from "react";
import { useEventListener } from "usehooks-ts";

type Params = {
  isBackgroundShown: boolean;
  chatAreaRef: RefObject<HTMLDivElement | null>;
  revealMaskWidthInPixels: number;
};

export const useSharpBackgroundRevealFollowingMouse = ({
  isBackgroundShown,
  chatAreaRef,
  revealMaskWidthInPixels
}: Params) => {
  const visibleBackgroundAreaRef = useRef<HTMLDivElement>(null);
  const sharpBackgroundRef = useRef<HTMLDivElement>(null);
  const latestMouseMoveRef = useRef<PointerEvent | null>(null);
  const pendingRevealFrameIdRef = useRef<number | null>(null);

  const hideSharpBackgroundReveal = () => {
    sharpBackgroundRef.current?.removeAttribute("data-revealed");
  };

  const moveSharpBackgroundRevealToMouse = (mouseMove: PointerEvent) => {
    const sharpBackground = sharpBackgroundRef.current;
    const visibleBackgroundArea = visibleBackgroundAreaRef.current;
    const chatArea = chatAreaRef.current;
    if (!sharpBackground || !visibleBackgroundArea || !chatArea) return;

    const chatAreaBounds = chatArea.getBoundingClientRect();
    const isMouseLeftOfChat = mouseMove.clientX < chatAreaBounds.left;
    const isMouseRightOfChat = mouseMove.clientX > chatAreaBounds.right;
    const isMouseOverChatArea = !isMouseLeftOfChat && !isMouseRightOfChat;
    if (isMouseOverChatArea) {
      hideSharpBackgroundReveal();
      return;
    }

    const visibleAreaBounds = visibleBackgroundArea.getBoundingClientRect();
    const isMouseOverVisibleBackground =
      mouseMove.clientX >= visibleAreaBounds.left &&
      mouseMove.clientX <= visibleAreaBounds.right &&
      mouseMove.clientY >= visibleAreaBounds.top &&
      mouseMove.clientY <= visibleAreaBounds.bottom;
    const isMouseOverPageContent =
      mouseMove.target instanceof Element &&
      isElementDrawingPageContent(mouseMove.target);
    if (!isMouseOverVisibleBackground || isMouseOverPageContent) {
      hideSharpBackgroundReveal();
      return;
    }

    const sharpBackgroundBounds = sharpBackground.getBoundingClientRect();
    const revealMaskLeft =
      mouseMove.clientX -
      sharpBackgroundBounds.left -
      revealMaskWidthInPixels / 2;
    const revealMaskTop =
      mouseMove.clientY -
      sharpBackgroundBounds.top -
      revealMaskWidthInPixels / 2;
    const revealClipStoppingAtChat = isMouseLeftOfChat
      ? `inset(0 ${sharpBackgroundBounds.right - chatAreaBounds.left}px 0 0)`
      : `inset(0 0 0 ${chatAreaBounds.right - sharpBackgroundBounds.left}px)`;
    sharpBackground.style.setProperty(
      "mask-position",
      `${revealMaskLeft}px ${revealMaskTop}px`
    );
    sharpBackground.style.setProperty("clip-path", revealClipStoppingAtChat);
    sharpBackground.setAttribute("data-revealed", "true");
  };

  useEventListener("pointermove", (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    if (!isBackgroundShown) {
      hideSharpBackgroundReveal();
      return;
    }
    latestMouseMoveRef.current = event;
    if (pendingRevealFrameIdRef.current !== null) return;
    pendingRevealFrameIdRef.current = requestAnimationFrame(() => {
      pendingRevealFrameIdRef.current = null;
      const latestMouseMove = latestMouseMoveRef.current;
      if (latestMouseMove) moveSharpBackgroundRevealToMouse(latestMouseMove);
    });
  });

  useEventListener("pointerout", (event: PointerEvent) => {
    const hasMouseLeftWindow = event.relatedTarget === null;
    if (hasMouseLeftWindow) hideSharpBackgroundReveal();
  });

  return { visibleBackgroundAreaRef, sharpBackgroundRef };
};
