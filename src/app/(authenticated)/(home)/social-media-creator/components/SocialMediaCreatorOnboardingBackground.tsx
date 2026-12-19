import { cn } from "@utils";

type Props = {
  isShown: boolean;
};

export const SocialMediaCreatorOnboardingBackground: React.FC<Props> = ({
  isShown
}) => (
  <div
    aria-hidden
    data-testid="social-media-creator-onboarding-background"
    className={cn(
      "pointer-events-none absolute inset-0 -z-10 overflow-hidden transition-opacity duration-700 ease-in-out",
      isShown ? "opacity-100" : "opacity-0"
    )}
  >
    <div className="absolute -inset-10 bg-[url('/assets/images/background/social-media-creator-onboarding.jpg')] bg-cover bg-center blur-[20px]" />
    <div className="absolute inset-0 bg-surface-primary/60" />
  </div>
);
