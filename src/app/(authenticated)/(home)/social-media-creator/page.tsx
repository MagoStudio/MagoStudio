"use client";

import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { SocialMediaCreatorOnboardingBackground } from "@home/social-media-creator/components/SocialMediaCreatorOnboardingBackground";
import { SocialMediaCreatorShortChatSession } from "@home/social-media-creator/components/SocialMediaCreatorShortChatSession";
import { useRef } from "react";

import { useShortChatSessionNumber } from "./useShortChatSessionNumber";

export default function SocialMediaCreatorPage() {
  const shortId = useSelectedProjectId();
  const chatSessionNumber = useShortChatSessionNumber(shortId);
  const chatAreaRef = useRef<HTMLDivElement>(null);

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-3 p-1 sm:p-3">
      <div className="relative isolate min-h-0 flex-1 overflow-hidden rounded-lg border border-glyph-invert-main">
        <SocialMediaCreatorOnboardingBackground
          isShown
          chatAreaRef={chatAreaRef}
        />
        <div
          ref={chatAreaRef}
          aria-hidden
          data-testid="social-media-creator-chat-area"
          className="pointer-events-none absolute inset-y-0 left-1/2 w-full max-w-90 -translate-x-1/2 md:max-w-156"
        />
        <div
          data-testid="social-media-creator-chat-column"
          className="absolute inset-0 flex flex-col"
        >
          <SocialMediaCreatorShortChatSession key={chatSessionNumber} />
        </div>
      </div>
    </div>
  );
}
