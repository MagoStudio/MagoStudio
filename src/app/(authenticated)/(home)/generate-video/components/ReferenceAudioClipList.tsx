import { Text } from "@components/Text";
import { ReferenceAudioClip } from "@domains/asset/utils/toReferenceAudioClip";
import { useTranslation } from "react-i18next";

import { GenerateVideoReferenceAudioLimits } from "../constants";
import { findReferenceAudioLengthProblem } from "../utils/findReferenceAudioLengthProblem";
import { roundToTenthOfSecond } from "../utils/roundToTenthOfSecond";
import { sumReferenceAudioSeconds } from "../utils/sumReferenceAudioSeconds";

import { ReferenceAudioClipRow } from "./ReferenceAudioClipRow";

type Props = {
  clips: ReferenceAudioClip[];
  limits: GenerateVideoReferenceAudioLimits;
  clipIntakeErrorMessages: string[];
  isDisabled: boolean;
  onRemoveClip: (assetId: string) => void;
};

export const ReferenceAudioClipList = ({
  clips,
  limits,
  clipIntakeErrorMessages,
  isDisabled,
  onRemoveClip
}: Props) => {
  const { t } = useTranslation();
  const readyClipDurationsSeconds = clips
    .filter((clip) => clip.status === "ready")
    .map((clip) => clip.durationSeconds ?? 0);
  const lengthProblem = findReferenceAudioLengthProblem({
    readyClipDurationsSeconds,
    limits
  });
  const hasClipsOrErrors =
    clips.length > 0 || clipIntakeErrorMessages.length > 0;
  if (!hasClipsOrErrors) return null;

  return (
    <div
      className="flex flex-col gap-2"
      role="group"
      aria-label={t("generate_video_page.reference_audio.list_label")}
    >
      {clips.map((clip, index) => (
        <ReferenceAudioClipRow
          key={clip.assetId}
          clip={clip}
          slot={index + 1}
          isDisabled={isDisabled}
          onRemoveClip={() => onRemoveClip(clip.assetId)}
        />
      ))}
      {clips.length > 0 && (
        <Text variant="2xs" color="glyph-tertiary">
          {t("generate_video_page.reference_audio.total", {
            totalSeconds: roundToTenthOfSecond(
              sumReferenceAudioSeconds(readyClipDurationsSeconds)
            ),
            maxTotalSeconds: limits.maxReferenceAudioTotalSeconds
          })}
        </Text>
      )}
      {lengthProblem && (
        <Text
          variant="sm"
          color={
            lengthProblem.isGenerateBlocked ? "glyph-error" : "glyph-warning"
          }
        >
          {t(lengthProblem.translationKey, lengthProblem.translationValues)}
        </Text>
      )}
      {clipIntakeErrorMessages.map((message) => (
        <Text key={message} variant="sm" color="glyph-error">
          {message}
        </Text>
      ))}
    </div>
  );
};
