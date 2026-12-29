import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useUpdateTrack } from "@domains/track/useUpdateTrack";
import { QueueItem } from "@hooks/queue/interface";
import { trackingUtils } from "@hooks/tracking/trackingUtils";
import { Layer } from "@schemas/layer";
import { useIsSettingsEditorOpenAtom, viewModeAtom } from "@store/atoms";
import { useAtom } from "jotai";

import { isCloudAccountActive } from "@/platform/cloudAccount";

import { useFilteredAndSortedTracks } from "./useFilteredAndSortedTracks";
import { useSelectedTrackIds } from "./useSelectedTrackIds";
import { useSetSelectedTrackIds } from "./useSetSelectedTrackIds";
import { checkIfShouldOpenTrackSettingsDrawer } from "./utils/checkIfShouldOpenTrackSettingsDrawer";
import { getNewTracksSelection } from "./utils/getNewTracksSelection";
import { isTrackOwnedByCloud } from "./utils/isTrackOwnedByCloud";
import { isWithinTrackSelectionLimit } from "./utils/isWithinTrackSelectionLimit";
import { updateViewModeIfNeeded } from "./utils/updateViewModeIfNeeded";

export const useChangeSelectedTracks = () => {
  const [viewMode, setViewMode] = useAtom(viewModeAtom);
  const selectedTrackIds = useSelectedTrackIds();
  const setSelectedTrackIds = useSetSelectedTrackIds();

  const [isTrackSettingsDrawerOpen, setIsTrackSettingsDrawerOpen] = useAtom(
    useIsSettingsEditorOpenAtom()
  );
  const { mutateAsync: updateTrack } = useUpdateTrack();
  const projectId = useSelectedProjectId();
  const markInteracted = async (track: Layer) => {
    if (
      !isCloudAccountActive() &&
      (await isTrackOwnedByCloud({ projectId, trackId: track.id }))
    )
      return;
    await updateTrack({
      layerId: track.id,
      layerName: track.name,
      layerData: {
        ...track.data,
        hasBeenInteractedWithSinceRenderFinished: true
      }
    });
  };

  const {
    data: { videoTrack, tracks }
  } = useFilteredAndSortedTracks();
  const allTracks = videoTrack ? [videoTrack, ...tracks] : tracks;
  const onSelectedTracksChange = ({
    clickedTrack,
    renderStatus,
    isMultiSelect,
    setIsPlaying
  }: {
    clickedTrack: Layer;
    renderStatus?: QueueItem["status"];
    isMultiSelect: boolean;
    setIsPlaying: (value: boolean) => void;
  }) => {
    if (!clickedTrack) {
      return;
    }

    const isFirstSourceVideo = clickedTrack.id === videoTrack?.id;

    if (
      !isFirstSourceVideo &&
      !clickedTrack.data.hasBeenInteractedWithSinceRenderFinished &&
      renderStatus === "FINISHED"
    ) {
      markInteracted(clickedTrack).catch((error: unknown) => {
        console.error(
          "Failed to mark track as interacted with after render finished:",
          error
        );
      });
    }
    const newTracksSelectionIds = getNewTracksSelection(
      clickedTrack.id,
      selectedTrackIds,
      isMultiSelect
    );

    const areSelectionsEqual =
      selectedTrackIds.length === newTracksSelectionIds.length &&
      selectedTrackIds.every((id) => newTracksSelectionIds.includes(id));

    trackingUtils.trackActions.click(clickedTrack.id);

    if (areSelectionsEqual) {
      return;
    }

    if (newTracksSelectionIds.length > 1) {
      setIsTrackSettingsDrawerOpen(false);
    }
    if (newTracksSelectionIds.length === 1) {
      const shouldOpenTrackSettingsDrawer =
        checkIfShouldOpenTrackSettingsDrawer(
          newTracksSelectionIds,
          clickedTrack,
          isTrackSettingsDrawerOpen
        );

      if (shouldOpenTrackSettingsDrawer) {
        setIsTrackSettingsDrawerOpen(true);
      }
    }
    if (!isWithinTrackSelectionLimit(newTracksSelectionIds.length)) {
      return;
    }
    setSelectedTrackIds(newTracksSelectionIds);

    setIsPlaying(false);

    const newSelectedTracks: Layer[] = newTracksSelectionIds
      .map((id) => allTracks.find((track: Layer) => track.id === id))
      .filter((track): track is Layer => !!track);

    const newSelectedTracksCount = newSelectedTracks.length;

    updateViewModeIfNeeded({
      newSelectedTracksCount,
      viewMode,
      setViewMode
    });
  };
  return {
    onSelectedTracksChange
  };
};
