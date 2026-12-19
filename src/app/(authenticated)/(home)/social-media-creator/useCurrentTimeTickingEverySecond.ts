import { useState } from "react";
import { useInterval } from "usehooks-ts";

const CLOCK_TICK_MS = 1000;

export const useCurrentTimeTickingEverySecond = () => {
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  useInterval(() => setCurrentTime(Date.now()), CLOCK_TICK_MS);
  return currentTime;
};
