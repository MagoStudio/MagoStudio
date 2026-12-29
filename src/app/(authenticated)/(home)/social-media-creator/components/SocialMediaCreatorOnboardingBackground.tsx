import { useSharpBackgroundRevealFollowingMouse } from "@home/social-media-creator/hooks/useSharpBackgroundRevealFollowingMouse";
import { fourPointStarRevealMask } from "@home/social-media-creator/utils/fourPointStarRevealMask";
import { cn } from "@utils";
import type { RefObject } from "react";

const onboardingPictureCoveringBackgroundClassName =
  "absolute -inset-10 bg-[url('/assets/images/background/social-media-creator-onboarding.jpg')] bg-cover bg-center";

type Props = {
  isShown: boolean;
  chatAreaRef: RefObject<HTMLDivElement | null>;
};

export const SocialMediaCreatorOnboardingBackground: React.FC<Props> = ({
  isShown,
  chatAreaRef
}) => {
  const { visibleBackgroundAreaRef, sharpBackgroundRef } =
    useSharpBackgroundRevealFollowingMouse({
      isBackgroundShown: isShown,
      chatAreaRef,
      revealMaskWidthInPixels: fourPointStarRevealMask.maskWidthInPixels
    });

  return (
    <div
      ref={visibleBackgroundAreaRef}
      aria-hidden
      data-testid="social-media-creator-onboarding-background"
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 overflow-hidden transition-opacity duration-700 ease-in-out",
        isShown ? "opacity-100" : "opacity-0"
      )}
    >
      <div
        className={cn(
          onboardingPictureCoveringBackgroundClassName,
          "blur-[20px]"
        )}
      />
      <div className="absolute inset-0 bg-surface-primary/60" />
      <div
        ref={sharpBackgroundRef}
        data-testid="social-media-creator-onboarding-background-sharp-reveal"
        className={cn(
          onboardingPictureCoveringBackgroundClassName,
          "opacity-0 transition-opacity duration-300 data-[revealed=true]:opacity-100"
        )}
        style={{
          maskImage: fourPointStarRevealMask.maskImage,
          maskSize: `${fourPointStarRevealMask.maskWidthInPixels}px ${fourPointStarRevealMask.maskWidthInPixels}px`,
          maskRepeat: "no-repeat"
        }}
      />
    </div>
  );
};
