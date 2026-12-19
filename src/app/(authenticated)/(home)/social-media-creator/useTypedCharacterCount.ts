import { useState } from "react";
import { useInterval } from "usehooks-ts";

const TYPING_TICK_MS = 30;
const CHARACTERS_TYPED_PER_TICK = 3;

export const useTypedCharacterCount = ({
  totalCharacterCount,
  isTextTypedLive
}: {
  totalCharacterCount: number;
  isTextTypedLive: boolean;
}) => {
  const [typedCharacterCount, setTypedCharacterCount] = useState(
    isTextTypedLive ? 0 : totalCharacterCount
  );
  const isTypingDone = typedCharacterCount >= totalCharacterCount;
  useInterval(
    () =>
      setTypedCharacterCount((characterCount) =>
        Math.min(
          totalCharacterCount,
          characterCount + CHARACTERS_TYPED_PER_TICK
        )
      ),
    isTypingDone ? null : TYPING_TICK_MS
  );
  return { typedCharacterCount, isTypingDone };
};
