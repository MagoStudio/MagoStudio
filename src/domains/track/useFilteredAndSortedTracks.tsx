import { useIsSelectedProjectATextToVideoProject } from "@domains/project/useIsSelectedProjectATextToVideoProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useSelectedShotId } from "@domains/shot/useSelectedShotId";
import { getFilteredAndSortedLayers } from "@utils";

import { useGetCurrentShotTrackIds } from "@/domains/track/data/useGetCurrentShotTrackIds";
import { useGetTracksById } from "@/domains/track/data/useGetTracksById";

import { getActiveRenderLayersInOrder } from "./utils/getActiveRenderLayersInOrder";

export const useFilteredAndSortedTracks = () => {
  const selectedProjectId = useSelectedProjectId();
  const { selectedShotId } = useSelectedShotId();
  const isSelectedProjectATextToVideoProject =
    useIsSelectedProjectATextToVideoProject();

  const { data: shotTrackIds, ...rest } = useGetCurrentShotTrackIds({
    selectedProjectId,
    selectedShotId
  });

  const { data: shotTracks } = useGetTracksById({
    trackIds: shotTrackIds || [],
    selectedProjectId,
    selectedShotId
  });

  const filteredAndSortedTracks = getFilteredAndSortedLayers(shotTracks);
  const isShotWithoutSourceVideoByDesign =
    isSelectedProjectATextToVideoProject &&
    filteredAndSortedTracks.length === 0;
  const data = {
    videoTrack: filteredAndSortedTracks[0],
    isShotWithoutSourceVideoByDesign,
    tracks: isShotWithoutSourceVideoByDesign
      ? getActiveRenderLayersInOrder(shotTracks ?? [])
      : filteredAndSortedTracks.slice(1)
  };
  return {
    data,
    ...rest
  };
};
