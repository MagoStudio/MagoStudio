import { useSelectedShotId } from "@domains/shot/useSelectedShotId";
import { useFilteredAndSortedTracks } from "@domains/track/useFilteredAndSortedTracks";

export type GenerateVideoShotRenderTracksStatus =
  | "loading"
  | "no_render_tracks"
  | "has_render_tracks";

export const useGenerateVideoShotRenderTracksStatus =
  (): GenerateVideoShotRenderTracksStatus => {
    const { selectedShotId } = useSelectedShotId();
    const {
      data: { tracks: renderTracksOfShot },
      isPending: isProjectPending
    } = useFilteredAndSortedTracks();

    const isShotStillResolving = isProjectPending || !selectedShotId;
    if (isShotStillResolving) return "loading";

    return renderTracksOfShot.length > 0
      ? "has_render_tracks"
      : "no_render_tracks";
  };
