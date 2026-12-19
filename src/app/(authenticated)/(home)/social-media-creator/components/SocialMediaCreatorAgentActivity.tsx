import { Text } from "@components/Text";
import { formatElapsedTime } from "@domains/socialMediaCreator/utils/formatElapsedTime";
import { cn } from "@utils";
import { useState } from "react";
import { useInterval } from "usehooks-ts";

type Props = {
  label: string;
  runStartedAt: number | null;
};

const TIMER_TICK_MS = 1000;

const DOT_ANIMATION_DELAY_CLASS_NAMES = [
  "[animation-delay:0ms]",
  "[animation-delay:200ms]",
  "[animation-delay:400ms]"
];

export const SocialMediaCreatorAgentActivity: React.FC<Props> = ({
  label,
  runStartedAt
}) => {
  const [now, setNow] = useState(() => Date.now());
  useInterval(
    () => setNow(Date.now()),
    runStartedAt === null ? null : TIMER_TICK_MS
  );

  return (
    <div
      data-testid="batch-thinking"
      className="flex items-center gap-1.5 text-glyph-primary"
    >
      <Text component="span" variant="md" color="glyph-primary">
        {label}
      </Text>
      <span aria-hidden className="flex items-center gap-1 pt-1">
        {DOT_ANIMATION_DELAY_CLASS_NAMES.map((animationDelayClassName) => (
          <span
            key={animationDelayClassName}
            className={cn(
              "h-1 w-1 animate-status-pulse rounded-full bg-current",
              animationDelayClassName
            )}
          />
        ))}
      </span>
      {runStartedAt !== null && (
        <Text
          component="span"
          variant="md"
          color="glyph-tertiary"
          data-testid="batch-run-timer"
          className="ml-1 tabular-nums"
        >
          {formatElapsedTime(now - runStartedAt)}
        </Text>
      )}
    </div>
  );
};
