import { useEffect } from "react";

import { useGetSelectedTrackIdsFromUrl } from "./data/useGetSelectedTrackIdsFromUrl";
import { useFilteredAndSortedTracks } from "./useFilteredAndSortedTracks";
import { useSetSelectedTrackIdsFromUrl } from "./useSelectedTrackIdsFromUrl";
import { findNewestTrack } from "./utils/findNewestTrack";

export const useBackfillSelectedTrackIds = () => {
  const trackIdsFromUrl = useGetSelectedTrackIdsFromUrl();
  const setSelectedTrackIdsFromUrl = useSetSelectedTrackIdsFromUrl();
  const {
    data: { videoTrack, tracks }
  } = useFilteredAndSortedTracks();

  const defaultSelectedTrackId = videoTrack?.id ?? findNewestTrack(tracks)?.id;
  const shouldBackfillDefaultSelectedTrack =
    trackIdsFromUrl.length === 0 && !!defaultSelectedTrackId;

  // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- external sync: persists the resolved default selection into the URL so a reload or shared link reproduces it
  useEffect(() => {
    if (!shouldBackfillDefaultSelectedTrack) {
      return;
    }
    setSelectedTrackIdsFromUrl([defaultSelectedTrackId]);
  }, [
    shouldBackfillDefaultSelectedTrack,
    defaultSelectedTrackId,
    setSelectedTrackIdsFromUrl
  ]);
};
