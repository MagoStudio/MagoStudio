import { useFilteredAndSortedTracks } from "@domains/track/useFilteredAndSortedTracks";

import { resolveShotMaxFrames } from "./utils/resolveShotMaxFrames";

export const useShotMaxFrames = () => {
  const { data } = useFilteredAndSortedTracks();
  return resolveShotMaxFrames({
    videoTrack: data.videoTrack,
    tracks: data.tracks
  });
};
