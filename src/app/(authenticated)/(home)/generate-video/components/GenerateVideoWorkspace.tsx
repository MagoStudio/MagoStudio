import { ROUTES } from "@config/constants";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { TEXT_TO_VIDEO_PROJECT_TYPE } from "@domains/scriptProject/constants";
import { useProjectTypeRedirect } from "@domains/scriptProject/useProjectTypeRedirect";
import { useBackfillSelectedShotId } from "@domains/shot/useBackfillSelectedShotId";
import { useBackfillSelectedTrackIds } from "@domains/track/useBackfillSelectedTrackIds";
import { useSelectedTrackIds } from "@domains/track/useSelectedTrackIds";
import { useSelectedTracks } from "@domains/track/useSelectedTracks";
import { ViewportFullscreenModal } from "@home/components/Navbar/ViewportFullscreenModal";
import { TrackSelectedPreviewArea } from "@home/components/RenderPreview/TrackSelectedPreviewArea";
import { ViewportToolbar } from "@home/components/VideoPreview/PreviewButtonGroup";
import {
  isViewportFullscreenOpenAtom,
  useIsSettingsEditorOpenAtom
} from "@store/atoms";
import { useAtom, useAtomValue } from "jotai";
import { redirect } from "next/navigation";

import { GenerateVideoEmptyState } from "./GenerateVideoEmptyState";
import { GenerateVideoSettingsHeader } from "./GenerateVideoSettingsHeader";
import { GenerateVideoSettingsPanel } from "./GenerateVideoSettingsPanel";
import { GenerateVideoTimelineBlock } from "./GenerateVideoTimelineBlock";

export const GenerateVideoWorkspace: React.FC = () => {
  const settingsOpen = useAtomValue(useIsSettingsEditorOpenAtom());
  const selectedProjectId = useSelectedProjectId();
  useProjectTypeRedirect(selectedProjectId, TEXT_TO_VIDEO_PROJECT_TYPE);
  useBackfillSelectedShotId();
  useBackfillSelectedTrackIds();
  const selectedTrackIds = useSelectedTrackIds();
  const { data: selectedTakes } = useSelectedTracks();
  const [isViewportFullscreenOpen, setIsViewportFullscreenOpen] = useAtom(
    isViewportFullscreenOpenAtom
  );

  if (!selectedProjectId) {
    redirect(ROUTES.GENERATE_VIDEO_PROJECTS);
  }

  const isAnyTakeSelected = selectedTrackIds.length > 0;

  return (
    <div
      className="relative flex flex-col h-full w-full overflow-hidden"
      role="main"
      data-testid="generate-video-page"
    >
      <div className="relative flex flex-1 min-h-0 w-full">
        <div className="flex flex-col min-h-0 flex-[1_1_0%] min-w-[calc(var(--width-track-settings)+320px)]">
          <div className="flex w-full h-12 shrink-0">
            <GenerateVideoSettingsHeader />
            <ViewportToolbar />
          </div>
          <div className="relative flex flex-1 min-h-0 w-full border-t border-t-glyph-invert-main">
            {settingsOpen && (
              <div className="relative flex flex-col py-1 isolate bg-surface-secondary w-track-settings shrink-0 overflow-hidden">
                <GenerateVideoSettingsPanel />
              </div>
            )}
            <div className="relative overflow-hidden flex flex-col justify-center items-center self-stretch flex-1 min-w-0 bg-surface-secondary border-l border-l-glyph-invert-main">
              {isAnyTakeSelected ? (
                <TrackSelectedPreviewArea />
              ) : (
                <GenerateVideoEmptyState />
              )}
            </div>
          </div>
        </div>
        <GenerateVideoTimelineBlock />
      </div>
      <ViewportFullscreenModal
        open={isViewportFullscreenOpen}
        onClose={() => setIsViewportFullscreenOpen(false)}
        trackName={selectedTakes?.[0]?.name || ""}
      >
        {isAnyTakeSelected && <TrackSelectedPreviewArea />}
      </ViewportFullscreenModal>
    </div>
  );
};
