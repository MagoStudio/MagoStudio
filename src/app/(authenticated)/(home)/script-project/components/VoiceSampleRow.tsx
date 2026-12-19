import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { LoadingIndicator } from "@components/LoadingIndicator";
import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

import { isVoiceSampleSpokenByMoreThanOnePerson } from "./utils/isVoiceSampleSpokenByMoreThanOnePerson";
import {
  VoiceSampleListItem,
  VoiceSampleListItemStatus
} from "./utils/voiceSampleListItem";

type Props = {
  sample: VoiceSampleListItem;
  isDisabled: boolean;
  isSamplePlaying: boolean;
  onPlaySample: () => void;
  onStopSample: () => void;
  onRemoveSample: () => void;
  "data-testid"?: string;
};

export const VoiceSampleRow = ({
  sample,
  isDisabled,
  isSamplePlaying,
  onPlaySample,
  onStopSample,
  onRemoveSample,
  "data-testid": testId
}: Props) => {
  const { t } = useTranslation();
  const isSampleBeingProcessed =
    sample.status === "uploading" || sample.status === "listening";
  const isSampleSpokenByMoreThanOnePerson =
    isVoiceSampleSpokenByMoreThanOnePerson(sample);
  const isSampleProblemShown =
    sample.status === "unreadable" || isSampleSpokenByMoreThanOnePerson;
  const readySampleStatusText = isSampleSpokenByMoreThanOnePerson
    ? t("script_project.voice.sample.status.several_speakers")
    : t("script_project.voice.sample.status.speech", {
        seconds: Math.round(sample.speechSeconds ?? 0)
      });
  const sampleStatusTextByStatus: Record<VoiceSampleListItemStatus, string> = {
    uploading: t("script_project.voice.sample.status.uploading"),
    listening: t("script_project.voice.sample.status.listening"),
    ready: readySampleStatusText,
    unreadable: t("script_project.voice.sample.status.unreadable")
  };

  return (
    <div
      className="flex items-center gap-3 rounded-lg border border-element-primary bg-surface-secondary px-3 py-2"
      data-testid={testId}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <Text variant="xs" weight="semibold" className="truncate">
          {sample.fileName}
        </Text>
        <div className="flex items-center gap-2">
          {isSampleBeingProcessed && <LoadingIndicator size="16" />}
          <Text
            variant="2xs"
            color={isSampleProblemShown ? "glyph-error" : "glyph-tertiary"}
          >
            {sampleStatusTextByStatus[sample.status]}
          </Text>
        </div>
      </div>
      {sample.status === "ready" && (
        <IconActionButton
          size="xs"
          variant="transparent"
          icon={
            <Icon
              iconSet="16"
              iconName={isSamplePlaying ? "stop" : "volume-up"}
            />
          }
          aria-label={
            isSamplePlaying
              ? t("script_project.voice.stop_voice_button.ariaLabel")
              : t("script_project.voice.sample.play_sample_button.ariaLabel", {
                  fileName: sample.fileName
                })
          }
          aria-pressed={isSamplePlaying}
          isDisabled={isDisabled}
          onPress={isSamplePlaying ? onStopSample : onPlaySample}
        />
      )}
      <IconActionButton
        size="xs"
        variant="transparent"
        icon={<Icon iconSet="16" iconName="delete" />}
        aria-label={t(
          "script_project.voice.sample.remove_sample_button.ariaLabel",
          { fileName: sample.fileName }
        )}
        isDisabled={isDisabled || isSampleBeingProcessed}
        onPress={onRemoveSample}
      />
    </div>
  );
};
