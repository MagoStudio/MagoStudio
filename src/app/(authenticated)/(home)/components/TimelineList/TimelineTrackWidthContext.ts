import { TRACK_WIDTH_WITHOUT_BORDER } from "@config/constants";
import { createContext } from "react";

export const TimelineTrackWidthContext = createContext(
  TRACK_WIDTH_WITHOUT_BORDER
);
