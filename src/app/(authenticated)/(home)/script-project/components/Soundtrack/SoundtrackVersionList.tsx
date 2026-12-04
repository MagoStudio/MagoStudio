import { CircularProgress } from "@components/CircularProgress";
import { GhostButton } from "@components/GhostButton";
import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { Text } from "@components/Text";
import { convertSoundtrackGainDbToPlaybackVolume } from "@domains/scriptProject/utils/convertSoundtrackGainDbToPlaybackVolume";
import { formatCutTimecode } from "@domains/scriptProject/utils/formatCutTimecode";
import { formatSoundtrackVersionGeneratedAt } from "@domains/scriptProject/utils/formatSoundtrackVersionGeneratedAt";
import { isSoundtrackVersionOutOfDate } from "@domains/scriptProject/utils/isSoundtrackVersionOutOfDate";
import { SHOT_FPS } from "@domains/scriptProject/utils/snapShotFrames";
import { SoundtrackVersion } from "@schemas/scriptProject";
import { cn } from "@utils";
import { useTranslation } from "react-i18next";

type Props = {
  soundtrackVersionsOldestFirst: SoundtrackVersion[];
  pinnedSoundtrackVersionId: string | null;
  currentCutDurationSeconds: number;
  playbackGainDb: number | null;
  onPinSoundtrackVersion: (soundtrackVersionId: string | null) => void;
  onDownloadSoundtrackVersion: (soundtrackVersion: SoundtrackVersion) => void;
  onDeleteSoundtrackVersion?: (soundtrackVersion: SoundtrackVersion) => void;
};

export const SoundtrackVersionList: React.FC<Props> = ({
  soundtrackVersionsOldestFirst,
  pinnedSoundtrackVersionId,
  currentCutDurationSeconds,
  playbackGainDb,
  onPinSoundtrackVersion,
  onDownloadSoundtrackVersion,
  onDeleteSoundtrackVersion
}) => {
  const { t } = useTranslation();
  const soundtrackVersionsNewestFirst =
    soundtrackVersionsOldestFirst.toReversed();

  return (
    <div
      className="flex flex-col gap-3"
      data-testid="script-project-soundtrack-version-list"
    >
      {soundtrackVersionsNewestFirst.map((soundtrackVersion) => {
        const soundtrackVersionId = soundtrackVersion.asset_id;
        const isSoundtrackVersionPinned =
          soundtrackVersionId === pinnedSoundtrackVersionId;
        const isSoundtrackVersionComposing =
          soundtrackVersion.status === "pending";
        const isSoundtrackVersionFailed = soundtrackVersion.status === "failed";
        const readySoundtrackUrl =
          soundtrackVersion.status === "ready" ? soundtrackVersion.url : null;
        const soundtrackVersionName = t("script_project.version_number.label", {
          number: soundtrackVersion.number
        });
        const videoLengthSoundtrackWasMadeForSeconds =
          soundtrackVersion.cut_duration_s ?? soundtrackVersion.duration_s;
        const canDeleteSoundtrackVersion =
          !!onDeleteSoundtrackVersion && !isSoundtrackVersionComposing;

        return (
          <div
            key={soundtrackVersionId}
            className={cn(
              "flex flex-col gap-2 rounded-xl border p-3",
              isSoundtrackVersionPinned
                ? "border-glyph-action-main"
                : "border-element-primary"
            )}
            data-testid={`soundtrack-version-${soundtrackVersionId}`}
          >
            <div className="flex min-w-0 items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Icon
                  iconSet="16"
                  iconName="volume-up"
                  className="shrink-0 text-glyph-tertiary"
                />
                <Text variant="xs" weight="semibold" className="shrink-0">
                  {soundtrackVersionName}
                </Text>
                {soundtrackVersion.created_at && (
                  <Text
                    variant="2xs"
                    color="glyph-tertiary"
                    className="truncate"
                  >
                    {formatSoundtrackVersionGeneratedAt(
                      soundtrackVersion.created_at
                    )}
                  </Text>
                )}
              </div>

              {isSoundtrackVersionComposing && (
                <span
                  className="flex shrink-0 items-center gap-1.5"
                  data-testid={`soundtrack-version-composing-${soundtrackVersionId}`}
                >
                  <CircularProgress size="sm" color="glyph-secondary" />
                  <Text variant="2xs" color="glyph-tertiary">
                    {t("script_project.soundtrack.version_pending.label")}
                  </Text>
                </span>
              )}
              {isSoundtrackVersionFailed && (
                <Text
                  variant="2xs"
                  color="glyph-error"
                  className="shrink-0"
                  data-testid={`soundtrack-version-failed-${soundtrackVersionId}`}
                >
                  {t("script_project.soundtrack.version_failed.label")}
                </Text>
              )}
              {readySoundtrackUrl &&
                (isSoundtrackVersionPinned ? (
                  <GhostButton
                    colorScheme="white"
                    onPress={() => onPinSoundtrackVersion(null)}
                    data-testid={`soundtrack-version-unpin-${soundtrackVersionId}`}
                  >
                    {t("script_project.unpin_soundtrack_version_button.label")}
                  </GhostButton>
                ) : (
                  <GhostButton
                    colorScheme="white"
                    onPress={() => onPinSoundtrackVersion(soundtrackVersionId)}
                    data-testid={`soundtrack-version-pin-${soundtrackVersionId}`}
                  >
                    {t("script_project.pin_button.label")}
                  </GhostButton>
                ))}
            </div>

            <Text
              variant="sm"
              color="glyph-secondary"
              lineHeight="relaxed"
              className="line-clamp-2"
            >
              {soundtrackVersion.prompt}
            </Text>

            {isSoundtrackVersionFailed && soundtrackVersion.error && (
              <Text variant="xs" color="glyph-error">
                {soundtrackVersion.error}
              </Text>
            )}

            {readySoundtrackUrl && (
              <audio
                ref={(soundtrackPlayer) => {
                  if (!soundtrackPlayer || playbackGainDb === null) return;
                  soundtrackPlayer.volume =
                    convertSoundtrackGainDbToPlaybackVolume(playbackGainDb);
                }}
                controls
                preload="none"
                src={readySoundtrackUrl}
                className="h-8 w-full scheme-dark"
                aria-label={t("script_project.soundtrack.player.ariaLabel", {
                  number: soundtrackVersion.number
                })}
                data-testid={`soundtrack-version-player-${soundtrackVersionId}`}
              />
            )}

            <div className="flex min-w-0 items-center gap-2">
              {videoLengthSoundtrackWasMadeForSeconds !== null && (
                <Text variant="2xs" color="glyph-tertiary" className="shrink-0">
                  {t("script_project.soundtrack_version_length.label", {
                    length: formatCutTimecode(
                      videoLengthSoundtrackWasMadeForSeconds * SHOT_FPS
                    )
                  })}
                </Text>
              )}
              {isSoundtrackVersionOutOfDate({
                soundtrackVersion,
                currentCutDurationSeconds
              }) && (
                <Text
                  variant="2xs"
                  color="glyph-warning"
                  className="truncate"
                  data-testid={`soundtrack-version-out-of-date-${soundtrackVersionId}`}
                >
                  {t("script_project.soundtrack_out_of_date.label")}
                </Text>
              )}
              <div className="ml-auto flex shrink-0 items-center gap-1">
                {readySoundtrackUrl && (
                  <IconActionButton
                    aria-label={t(
                      "script_project.soundtrack_download_button.label"
                    )}
                    icon={<Icon iconSet="16" iconName="download" />}
                    size="xs"
                    onPress={() =>
                      onDownloadSoundtrackVersion(soundtrackVersion)
                    }
                    data-testid={`soundtrack-version-download-${soundtrackVersionId}`}
                  />
                )}
                {canDeleteSoundtrackVersion && (
                  <IconActionButton
                    aria-label={t(
                      "script_project.soundtrack_delete_button.label"
                    )}
                    icon={<Icon iconSet="16" iconName="delete" />}
                    size="xs"
                    onPress={() => onDeleteSoundtrackVersion(soundtrackVersion)}
                    data-testid={`soundtrack-version-delete-${soundtrackVersionId}`}
                  />
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
