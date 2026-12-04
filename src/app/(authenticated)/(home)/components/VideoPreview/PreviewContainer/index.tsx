import { aspectRatios } from "@config/constants";
import { getAssetDimensions } from "@domains/asset/utils/getAssetDimensions";
import { useIsSelectedProjectATextToVideoProject } from "@domains/project/useIsSelectedProjectATextToVideoProject";
import { useFilteredAndSortedTracks } from "@domains/track/useFilteredAndSortedTracks";
import { getTrackAssetData } from "@domains/track/utils/getTrackAssetData";

const [HORIZONTAL_WIDTH, HORIZONTAL_HEIGHT] = aspectRatios.horizontal;
const VIDEO_PROJECT_PREVIEW_ASPECT_RATIO = HORIZONTAL_WIDTH / HORIZONTAL_HEIGHT;

type Props = {
  children: React.ReactNode;
};

export const PreviewContainer: React.FC<Props> = ({ children }) => {
  const {
    data: { videoTrack }
  } = useFilteredAndSortedTracks();

  const isSelectedProjectATextToVideoProject =
    useIsSelectedProjectATextToVideoProject();

  const { width, height } = getAssetDimensions(getTrackAssetData(videoTrack));
  const hasInputVideoDimensions = !!width && !!height;

  if (!hasInputVideoDimensions && !isSelectedProjectATextToVideoProject) {
    return null;
  }

  const aspectRatio = hasInputVideoDimensions
    ? width / height
    : VIDEO_PROJECT_PREVIEW_ASPECT_RATIO;

  return (
    <div className="h-full w-full flex items-center justify-center">
      <div
        className={
          "flex flex-col items-center justify-center bg-surface-bg-300 p-6 w-full h-auto"
        }
        style={{
          aspectRatio: aspectRatio.toString()
        }}
      >
        {children}
      </div>
    </div>
  );
};
