import { useContext } from "react";

import { TimelineTrackWidthContext } from "../TimelineTrackWidthContext";

export const useTimelineTrackWidthPx = (): number =>
  useContext(TimelineTrackWidthContext);
