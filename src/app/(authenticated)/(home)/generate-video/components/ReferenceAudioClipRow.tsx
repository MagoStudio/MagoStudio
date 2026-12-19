import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { LoadingIndicator } from "@components/LoadingIndicator";
import { Text } from "@components/Text";
import {
  ReferenceAudioClip,
  ReferenceAudioClipRowStatus
} from "@domains/asset/utils/toReferenceAudioClip";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { roundToTenthOfSecond } from "../utils/roundToTenthOfSecond";

type Props = {
  clip: ReferenceAudioClip;
  slot: number;
  isDisabled: boolean;
  onRemoveClip: () => void;
};

export const ReferenceAudioClipRow = ({
  clip,
  slot,
  isDisabled,
  onRemoveClip
}: Props) => {
  const { t } = useTranslation();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isClipPlaying, setIsClipPlaying] = useState(false);
  const fileName =
    clip.fileName ??
    t("generate_video_page.reference_audio.tag_label", { slot });
  const isClipBeingProcessed =
    clip.status === "uploading" || clip.status === "preparing";
  const statusTextByStatus: Record<ReferenceAudioClipRowStatus, string> = {
    uploading: t("generate_video_page.reference_audio.status.uploading"),
    preparing: t("generate_video_page.reference_audio.status.preparing"),
    ready: t("generate_video_page.reference_audio.status.ready", {
      seconds: roundToTenthOfSecond(clip.durationSeconds ?? 0)
    }),
    failed:
      clip.failureReason ??
      t("generate_video_page.reference_audio.status.failed")
  };

  const stopClip = (audio: HTMLAudioElement) => {
    audio.pause();
    audio.currentTime = 0;
    setIsClipPlaying(false);
  };

  const playClip = async (audio: HTMLAudioElement, playableUrl: string) => {
    audio.src = playableUrl;
    audio.currentTime = 0;
    setIsClipPlaying(true);
    try {
      await audio.play();
    } catch {
      setIsClipPlaying(false);
    }
  };

  const toggleClip = () => {
    const audio = audioRef.current;
    if (!audio || !clip.playableUrl) return;
    if (isClipPlaying) {
      stopClip(audio);
      return;
    }
    void playClip(audio, clip.playableUrl);
  };

  return (
    <div
      className="flex items-center gap-3 rounded-lg border border-element-primary bg-surface-secondary px-3 py-2"
      data-testid="reference-audio-clip-row"
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <Text variant="xs" weight="semibold" className="truncate">
          {fileName}
        </Text>
        <div className="flex items-center gap-2">
          {isClipBeingProcessed && <LoadingIndicator size="16" />}
          <Text variant="2xs" color="glyph-tertiary">
            {t("generate_video_page.reference_audio.tag_label", { slot })}
          </Text>
          <Text
            variant="2xs"
            color={clip.status === "failed" ? "glyph-error" : "glyph-tertiary"}
          >
            {statusTextByStatus[clip.status]}
          </Text>
        </div>
      </div>
      {clip.status === "ready" && (
        <IconActionButton
          size="xs"
          variant="transparent"
          icon={
            <Icon
              iconSet="16"
              iconName={isClipPlaying ? "stop" : "volume-up"}
            />
          }
          aria-label={
            isClipPlaying
              ? t("generate_video_page.reference_audio.stop_button.ariaLabel", {
                  fileName
                })
              : t("generate_video_page.reference_audio.play_button.ariaLabel", {
                  fileName
                })
          }
          aria-pressed={isClipPlaying}
          onPress={toggleClip}
        />
      )}
      <IconActionButton
        size="xs"
        variant="transparent"
        icon={<Icon iconSet="16" iconName="delete" />}
        aria-label={t(
          "generate_video_page.reference_audio.remove_button.ariaLabel",
          { fileName }
        )}
        isDisabled={isDisabled || clip.status === "uploading"}
        onPress={onRemoveClip}
      />
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => setIsClipPlaying(false)}
      />
    </div>
  );
};
