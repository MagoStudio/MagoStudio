import { isMaskTrack } from "@domains/track/utils/isMaskTrack";

import { useFilteredAndSortedTracks } from "./useFilteredAndSortedTracks";

export const useDoesSelectedShotHaveMaskTrack = (): boolean => {
  const {
    data: { tracks }
  } = useFilteredAndSortedTracks();

  return tracks.some(isMaskTrack);
};
