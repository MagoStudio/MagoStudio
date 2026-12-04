import { AnimatedGradient } from "@components/AnimatedGradient";
import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { MainButton } from "@components/MainButton";
import { Text } from "@components/Text";
import { formatCutTimecode } from "@domains/scriptProject/utils/formatCutTimecode";
import { measureSoundtrackOnCutTimeline } from "@domains/scriptProject/utils/measureSoundtrackOnCutTimeline";
import { SoundtrackLaneState } from "@domains/scriptProject/utils/resolveSoundtrackLaneState";
import { SHOT_FPS } from "@domains/scriptProject/utils/snapShotFrames";
import { SoundtrackVersion } from "@schemas/scriptProject";
import { cn } from "@utils";
import { useTranslation } from "react-i18next";

import { SoundtrackClipGainLine } from "./SoundtrackClipGainLine";

const MINIMUM_SOUNDTRACK_VERSIONS_WORTH_LISTING = 2;

type Props = {
  soundtrackLaneState: SoundtrackLaneState;
  pinnedSoundtrackVersion: SoundtrackVersion | null;
  readySoundtrackVersionCount: number;
  cutTotalDurationFrames: number;
  onGenerateSoundtrack: () => void;
  onRegenerateSoundtrack: () => void;
  onDownloadSoundtrackVersion: (soundtrackVersion: SoundtrackVersion) => void;
  onDeleteSoundtrackVersion?: (soundtrackVersion: SoundtrackVersion) => void;
  isSoundtrackMuted: boolean;
  onToggleSoundtrackMuted: () => void;
  chosenSoundtrackGainDb: number | null;
  minSoundtrackGainDb: number;
  maxSoundtrackGainDb: number;
  onSoundtrackGainChange: (gainDb: number) => void;
};

export const SoundtrackLane: React.FC<Props> = ({
  soundtrackLaneState,
  pinnedSoundtrackVersion,
  readySoundtrackVersionCount,
  cutTotalDurationFrames,
  onGenerateSoundtrack,
  onRegenerateSoundtrack,
  onDownloadSoundtrackVersion,
  onDeleteSoundtrackVersion,
  isSoundtrackMuted,
  onToggleSoundtrackMuted,
  chosenSoundtrackGainDb,
  minSoundtrackGainDb,
  maxSoundtrackGainDb,
  onSoundtrackGainChange
}) => {
  const { t } = useTranslation();
  const isSoundtrackClipShown =
    (soundtrackLaneState === "ready" || soundtrackLaneState === "outOfDate") &&
    pinnedSoundtrackVersion !== null;
  const areSoundtrackVersionsWorthListing =
    readySoundtrackVersionCount >= MINIMUM_SOUNDTRACK_VERSIONS_WORTH_LISTING;
  const isSoundtrackLaneEmpty =
    soundtrackLaneState === "empty" ||
    soundtrackLaneState === "musicOff" ||
    soundtrackLaneState === "disabled";
  const soundtrackLaneEmptyLabel =
    soundtrackLaneState === "disabled"
      ? t("script_project.soundtrack_no_visible_scenes.label")
      : soundtrackLaneState === "musicOff"
        ? t("script_project.soundtrack.none_option.label")
        : t("script_project.soundtrack_lane_empty.label");

  const isSoundtrackMuteToggleShown =
    pinnedSoundtrackVersion !== null || isSoundtrackMuted;
  const soundtrackMuteToggle = isSoundtrackMuteToggleShown && (
    <IconActionButton
      aria-label={t(
        isSoundtrackMuted
          ? "actions.unmute_sound.label"
          : "actions.mute_sound.label"
      )}
      icon={
        <Icon
          iconSet="16"
          iconName={isSoundtrackMuted ? "volume-off" : "volume-up"}
        />
      }
      size="xs"
      onPress={onToggleSoundtrackMuted}
      className="absolute top-1/2 -left-6 -translate-y-1/2"
      data-testid="cut-timeline-soundtrack-mute-toggle"
    />
  );

  if (isSoundtrackClipShown) {
    const soundtrackOnCutTimeline = measureSoundtrackOnCutTimeline({
      cutTotalDurationFrames,
      soundtrackDurationFrames:
        pinnedSoundtrackVersion.duration_s === null
          ? cutTotalDurationFrames
          : Math.round(pinnedSoundtrackVersion.duration_s * SHOT_FPS)
    });
    const doesCutRunPastSoundtrack =
      soundtrackOnCutTimeline.cutWithoutSoundtrackFrames > 0;

    return (
      <div className="relative mt-2 w-full">
        {soundtrackMuteToggle}
        <div
          className="group relative flex h-10 w-full items-center overflow-hidden"
          data-testid={`cut-timeline-soundtrack-lane-${soundtrackLaneState}`}
        >
          <div
            className="relative flex h-full min-w-min shrink-0 items-center gap-2 overflow-hidden rounded bg-element-primary px-2"
            style={{
              width: `${soundtrackOnCutTimeline.soundtrackWithinCutWidthPercent}%`
            }}
            title={pinnedSoundtrackVersion.prompt}
            data-testid="cut-timeline-soundtrack-clip"
          >
            {areSoundtrackVersionsWorthListing && (
              <Text
                variant="xs"
                color="glyph-tertiary"
                className="shrink-0 self-start pt-1"
                data-testid="cut-timeline-soundtrack-version-name"
              >
                {t("script_project.version_number.label", {
                  number: pinnedSoundtrackVersion.number
                })}
              </Text>
            )}
            {chosenSoundtrackGainDb !== null && (
              <SoundtrackClipGainLine
                chosenGainDb={chosenSoundtrackGainDb}
                minGainDb={minSoundtrackGainDb}
                maxGainDb={maxSoundtrackGainDb}
                onGainChange={onSoundtrackGainChange}
              />
            )}
            <div className="relative z-10 ml-auto flex shrink-0 items-center gap-2">
              <IconActionButton
                aria-label={t(
                  "script_project.regenerate_soundtrack_button.label"
                )}
                icon={<Icon iconSet="16" iconName="edit" />}
                size="xs"
                onPress={onRegenerateSoundtrack}
                className="shrink-0"
                data-testid="cut-timeline-soundtrack-regenerate"
              />
              <IconActionButton
                aria-label={t(
                  "script_project.soundtrack_download_button.label"
                )}
                icon={<Icon iconSet="16" iconName="download" />}
                size="xs"
                onPress={() =>
                  onDownloadSoundtrackVersion(pinnedSoundtrackVersion)
                }
                className="shrink-0"
                data-testid="cut-timeline-soundtrack-download"
              />
              {onDeleteSoundtrackVersion && (
                <IconActionButton
                  aria-label={t(
                    "script_project.soundtrack_delete_button.label"
                  )}
                  icon={<Icon iconSet="16" iconName="delete" />}
                  size="xs"
                  onPress={() =>
                    onDeleteSoundtrackVersion(pinnedSoundtrackVersion)
                  }
                  className="shrink-0"
                  data-testid="cut-timeline-soundtrack-delete"
                />
              )}
            </div>
          </div>
          {doesCutRunPastSoundtrack && (
            <div
              className="flex h-full min-w-0 flex-1 items-center overflow-hidden rounded border border-dashed border-element-primary px-2"
              data-testid="cut-timeline-soundtrack-missing-at-video-end"
            >
              <Text variant="2xs" color="glyph-tertiary" className="truncate">
                {t("script_project.soundtrack_missing_at_video_end.label", {
                  duration: formatCutTimecode(
                    soundtrackOnCutTimeline.cutWithoutSoundtrackFrames
                  )
                })}
              </Text>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative mt-2 w-full">
      {soundtrackMuteToggle}
      <div
        className={cn(
          "group relative flex h-10 w-full items-center gap-2 overflow-hidden rounded px-2",
          isSoundtrackLaneEmpty && "border border-dashed border-element-primary"
        )}
        data-testid={`cut-timeline-soundtrack-lane-${soundtrackLaneState}`}
      >
        {soundtrackLaneState === "generating" && <AnimatedGradient />}

        <Icon
          iconSet="16"
          iconName="volume-up"
          className={cn(
            "relative shrink-0",
            soundtrackLaneState === "generating"
              ? "text-glyph-primary-on-pic"
              : "text-glyph-tertiary"
          )}
        />

        {isSoundtrackLaneEmpty && (
          <>
            <Text variant="xs" color="glyph-tertiary" className="truncate">
              {soundtrackLaneEmptyLabel}
            </Text>
            <MainButton
              size="sm"
              colorScheme="secondary"
              isDisabled={soundtrackLaneState === "disabled"}
              onPress={onGenerateSoundtrack}
              className="ml-auto shrink-0"
              data-testid="script-project-generate-soundtrack"
            >
              {t("script_project.generate_soundtrack_button.label")}
            </MainButton>
          </>
        )}

        {soundtrackLaneState === "generating" && (
          <Text
            variant="xs"
            color="glyph-primary-on-pic"
            className="relative truncate"
          >
            {t("script_project.soundtrack_lane_generating.label")}
          </Text>
        )}
      </div>
    </div>
  );
};
