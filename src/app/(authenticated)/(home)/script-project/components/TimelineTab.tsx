import { Text } from "@components/Text";
import { useCutShotDurations } from "@domains/scriptProject/useCutShotDurations";
import { useExportCut } from "@domains/scriptProject/useExportCut";
import { useProjectCut } from "@domains/scriptProject/useProjectCut";
import { useProjectOutputSize } from "@domains/scriptProject/useProjectOutputSize";
import { useShotsByDropped } from "@domains/scriptProject/useShotsByDropped";
import { useShotVersionReview } from "@domains/scriptProject/useShotVersionReview";
import { buildCutTimelineClips } from "@domains/scriptProject/utils/buildCutTimelineClips";
import { filterCutToActiveScript } from "@domains/scriptProject/utils/filterCutToActiveScript";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

import { CutDownloadMenu } from "./CutDownloadMenu";
import { CutExportFailedDialog } from "./CutExportFailedDialog";
import { CutPlayer } from "./CutTimeline/CutPlayer";
import { CutTimeline } from "./CutTimeline/CutTimeline";
import { useCutPlayback } from "./CutTimeline/hooks/useCutPlayback";
import { CutSoundtrackPlayer } from "./Soundtrack/CutSoundtrackPlayer";
import { useTimelineSoundtrack } from "./Soundtrack/hooks/useTimelineSoundtrack";
import { SoundtrackDialog } from "./Soundtrack/SoundtrackDialog";
import { SoundtrackLane } from "./Soundtrack/SoundtrackLane";
import { TabToolbarPortal } from "./TabToolbarPortal";

type Props = {
  projectId: string;
  tabToolbarContainer: HTMLElement | null;
};

export const TimelineTab: React.FC<Props> = ({
  projectId,
  tabToolbarContainer
}) => {
  const { t } = useTranslation();

  const { data: cut } = useProjectCut(projectId);
  const { outputSize, shotFrames } = useProjectOutputSize(projectId);
  const { shotsDroppedByRecast } = useShotsByDropped(projectId);
  const { markVersionsViewed } = useShotVersionReview(projectId);
  const { cutShotsInActiveScript: shots } = filterCutToActiveScript(
    cut,
    shotsDroppedByRecast
  );
  const {
    downloadCut,
    downloadOneShot,
    downloadCutAsZipAndDismiss,
    isExportingCut,
    isDownloadingCut,
    downloadableShotCount,
    isAnySceneInCutHiddenUntilDubLands,
    canDownloadCombinedVideo,
    failedExport,
    dismissFailedExport
  } = useExportCut(projectId, shots, cut?.export?.url);

  const { durationSecondsByAssetId, isEveryDurationSettled } =
    useCutShotDurations(shots);
  const { clips, totalDurationFrames } = buildCutTimelineClips(
    shots,
    durationSecondsByAssetId,
    shotFrames
  );

  const soundtrackPlayerRef = useRef<HTMLAudioElement>(null);

  const {
    activeClipIndex,
    isCutPlaying,
    canCutPlay,
    playheadRef,
    toggleCutPlayback,
    seekCutToPercent,
    registerClipVideoElement,
    handleActiveClipEnded,
    handleActiveClipError
  } = useCutPlayback({ clips, totalDurationFrames, soundtrackPlayerRef });

  const {
    soundtrack,
    soundtrackLaneState,
    pinnedSoundtrackVersion,
    soundtrackVersionInCutDownloads,
    soundtrackFilesAddedToSeparateFiles,
    isSoundtrackMuted,
    toggleSoundtrackMuted,
    isSoundtrackGenerating,
    isSoundtrackComposeSubmitting,
    soundtrackDialog,
    openSoundtrackDialog,
    openSoundtrackDialogWithPinnedVersionPrompt,
    closeSoundtrackDialog,
    setDraftSoundtrackPrompt,
    generateSoundtrackForWholeCut,
    pinSoundtrackVersion,
    downloadSoundtrackVersion,
    deleteSoundtrackVersion,
    chosenSoundtrackGainDb,
    setChosenSoundtrackGainDb,
    downloadCutWithSoundtrack,
    isDownloadingWithSoundtrack
  } = useTimelineSoundtrack({
    projectId,
    visibleShotCount: clips.length,
    totalDurationFrames
  });

  const isCombinedVideoMixedWithSoundtrack =
    soundtrackVersionInCutDownloads !== null;
  const isCombinedVideoWaitingForSoundtrack =
    isCombinedVideoMixedWithSoundtrack && isSoundtrackGenerating;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {failedExport && (
        <CutExportFailedDialog
          isOpen
          reasonLabel={t(failedExport.labelKey, {
            shots: failedExport.shotNumbers.join(", ")
          })}
          isDownloadingZip={isDownloadingCut}
          isZipDownloadDisabled={isAnySceneInCutHiddenUntilDubLands}
          onCancel={dismissFailedExport}
          onDownloadZip={() =>
            void downloadCutAsZipAndDismiss(soundtrackFilesAddedToSeparateFiles)
          }
        />
      )}
      <TabToolbarPortal container={tabToolbarContainer}>
        {!canDownloadCombinedVideo && (
          <Text variant="xs" color="glyph-tertiary">
            {t("script_project.export_will_be_separate_files.label")}
          </Text>
        )}
        {canDownloadCombinedVideo && isCombinedVideoWaitingForSoundtrack && (
          <Text
            variant="xs"
            color="glyph-tertiary"
            data-testid="script-project-combined-video-waits-for-soundtrack"
          >
            {t("script_project.combined_video_waits_for_soundtrack.label")}
          </Text>
        )}
        <CutDownloadMenu
          canCutBeCombinedIntoOneVideo={
            canDownloadCombinedVideo && !isCombinedVideoWaitingForSoundtrack
          }
          isCutDownloadDisabled={
            downloadableShotCount === 0 ||
            isExportingCut ||
            isAnySceneInCutHiddenUntilDubLands
          }
          isCutDownloading={isExportingCut || isDownloadingWithSoundtrack}
          onDownloadCombinedVideo={() =>
            isCombinedVideoMixedWithSoundtrack
              ? downloadCutWithSoundtrack()
              : void downloadCut()
          }
          onDownloadSeparateFiles={() =>
            void downloadCutAsZipAndDismiss(soundtrackFilesAddedToSeparateFiles)
          }
        />
      </TabToolbarPortal>

      <div className="flex min-h-0 flex-1 flex-col gap-4 p-6">
        <CutPlayer
          clips={clips}
          activeClipIndex={activeClipIndex}
          outputSize={outputSize}
          isCutPlaying={isCutPlaying}
          canCutPlay={canCutPlay}
          onTogglePlayback={toggleCutPlayback}
          onClipPlay={(playedVersionAssetId) => {
            if (playedVersionAssetId)
              markVersionsViewed([playedVersionAssetId]);
          }}
          onClipEnded={handleActiveClipEnded}
          onClipError={handleActiveClipError}
          registerClipVideoElement={registerClipVideoElement}
        />

        <CutTimeline
          clips={clips}
          totalDurationFrames={totalDurationFrames}
          activeClipIndex={activeClipIndex}
          isCutPlaying={isCutPlaying}
          isEveryDurationSettled={isEveryDurationSettled}
          playheadRef={playheadRef}
          onSeekToPercent={seekCutToPercent}
          onDownloadClip={(clip) => {
            const cutShot = shots.find(
              (shot) => shot.timeline_id === clip.timelineId
            );
            if (cutShot) void downloadOneShot(cutShot);
          }}
        >
          {soundtrack && (
            <SoundtrackLane
              soundtrackLaneState={soundtrackLaneState}
              pinnedSoundtrackVersion={pinnedSoundtrackVersion}
              readySoundtrackVersionCount={
                soundtrack.versions.filter(
                  (version) => version.status === "ready"
                ).length
              }
              cutTotalDurationFrames={totalDurationFrames}
              onGenerateSoundtrack={openSoundtrackDialog}
              onRegenerateSoundtrack={
                openSoundtrackDialogWithPinnedVersionPrompt
              }
              onDownloadSoundtrackVersion={downloadSoundtrackVersion}
              onDeleteSoundtrackVersion={deleteSoundtrackVersion}
              isSoundtrackMuted={isSoundtrackMuted}
              onToggleSoundtrackMuted={toggleSoundtrackMuted}
              chosenSoundtrackGainDb={chosenSoundtrackGainDb}
              minSoundtrackGainDb={soundtrack.gain_db_min}
              maxSoundtrackGainDb={soundtrack.gain_db_max}
              onSoundtrackGainChange={setChosenSoundtrackGainDb}
            />
          )}
        </CutTimeline>
      </div>

      {pinnedSoundtrackVersion?.url && (
        <CutSoundtrackPlayer
          soundtrackUrl={pinnedSoundtrackVersion.url}
          isSoundtrackMuted={isSoundtrackMuted}
          playbackGainDb={chosenSoundtrackGainDb}
          soundtrackPlayerRef={soundtrackPlayerRef}
        />
      )}
      {soundtrack && (
        <SoundtrackDialog
          projectId={projectId}
          soundtrack={soundtrack}
          isOpen={soundtrackDialog.isSoundtrackDialogOpen}
          draftSoundtrackPrompt={soundtrackDialog.draftSoundtrackPrompt}
          isSoundtrackComposeSubmitting={isSoundtrackComposeSubmitting}
          pinnedSoundtrackVersionId={pinnedSoundtrackVersion?.asset_id ?? null}
          chosenSoundtrackGainDb={chosenSoundtrackGainDb}
          onDraftSoundtrackPromptChange={setDraftSoundtrackPrompt}
          onGenerateSoundtrack={generateSoundtrackForWholeCut}
          onPinSoundtrackVersion={pinSoundtrackVersion}
          onDownloadSoundtrackVersion={downloadSoundtrackVersion}
          onDeleteSoundtrackVersion={deleteSoundtrackVersion}
          onClose={closeSoundtrackDialog}
        />
      )}
    </div>
  );
};
