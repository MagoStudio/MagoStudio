import { Checkbox } from "@components/Checkbox";
import { CreditCoin } from "@components/CreditCoin";
import { FileDropZone } from "@components/FileDropZone";
import { LinearProgress } from "@components/LinearProgress";
import { LoadingIndicator } from "@components/LoadingIndicator";
import { MainButton } from "@components/MainButton";
import { Text } from "@components/Text";
import { cn } from "@utils";
import { useId } from "react";
import { RadioGroup } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { isVoiceCloneAllowedFromSamples } from "./utils/isVoiceCloneAllowedFromSamples";
import { sumUsableVoiceSampleSpeechSeconds } from "./utils/sumUsableVoiceSampleSpeechSeconds";
import {
  VOICE_CLONE_MAX_SAMPLES,
  VOICE_CLONE_MIN_SPEECH_SECONDS
} from "./utils/voiceCloneLimits";
import { VOICE_SAMPLE_ACCEPTED_FILE_TYPES } from "./utils/voiceSampleAcceptedFileTypes";
import { VoiceSampleListItem } from "./utils/voiceSampleListItem";
import { VoiceRadioCard } from "./VoiceRadioCard";
import { VoiceSampleRow } from "./VoiceSampleRow";

const CLONED_VOICE_RADIO_VALUE = "cloned-voice";

export type VoiceSamplePanelViewProps = {
  characterName: string;
  samples: VoiceSampleListItem[];
  isConsentGiven: boolean;
  isDisabled: boolean;
  isVoiceLibraryUnavailable: boolean;
  isFindingCharacterVoice: boolean;
  isCloneVoiceRequestPending: boolean;
  cloneVoiceCreditCost: number | null;
  hasClonedVoice: boolean;
  isClonedVoiceChosenForCharacter: boolean;
  isClonedVoiceMadeFromCurrentSamples: boolean;
  cloneRefusalReasons: string[];
  failedRequestMessage: string | null;
  playingSampleId: string | null;
  isClonedVoicePlaying: boolean;
  onSampleFilesChosen: (files: File[]) => void;
  onPlaySample: (sample: VoiceSampleListItem) => void;
  onStopPlayback: () => void;
  onRemoveSample: (sample: VoiceSampleListItem) => void;
  onConsentChange: (isConsentGiven: boolean) => void;
  onCloneVoice: () => void;
  onChooseClonedVoice: () => void;
  onPlayClonedVoice: () => void;
};

export const VoiceSamplePanelView = ({
  characterName,
  samples,
  isConsentGiven,
  isDisabled,
  isVoiceLibraryUnavailable,
  isFindingCharacterVoice,
  isCloneVoiceRequestPending,
  cloneVoiceCreditCost,
  hasClonedVoice,
  isClonedVoiceChosenForCharacter,
  isClonedVoiceMadeFromCurrentSamples,
  cloneRefusalReasons,
  failedRequestMessage,
  playingSampleId,
  isClonedVoicePlaying,
  onSampleFilesChosen,
  onPlaySample,
  onStopPlayback,
  onRemoveSample,
  onConsentChange,
  onCloneVoice,
  onChooseClonedVoice,
  onPlayClonedVoice
}: VoiceSamplePanelViewProps) => {
  const { t } = useTranslation();
  const consentCheckboxInputId = useId();
  const usableSpeechSeconds = sumUsableVoiceSampleSpeechSeconds(samples);
  const hasEnoughSpeechToClone =
    usableSpeechSeconds >= VOICE_CLONE_MIN_SPEECH_SECONDS;
  const isSampleSlotLeft = samples.length < VOICE_CLONE_MAX_SAMPLES;
  const isSpeechMeterShown = samples.length > 0;
  const isCloneRefusalShown = cloneRefusalReasons.length > 0;
  const isCloneVoiceButtonDisabled =
    isDisabled ||
    isFindingCharacterVoice ||
    isCloneVoiceRequestPending ||
    isClonedVoiceMadeFromCurrentSamples ||
    !isVoiceCloneAllowedFromSamples({ samples, isConsentGiven });

  return (
    <div
      className="flex flex-col gap-3 rounded-xl border border-element-primary bg-surface-primary p-3"
      data-testid="voice-sample-panel"
    >
      <div className="flex flex-col gap-1.5">
        <Text variant="xs" weight="semibold">
          {t("script_project.voice.sample.label")}
        </Text>
        <Text variant="2xs" color="glyph-tertiary">
          {t("script_project.voice.sample.hint", {
            minSeconds: VOICE_CLONE_MIN_SPEECH_SECONDS,
            maxSamples: VOICE_CLONE_MAX_SAMPLES
          })}
        </Text>
      </div>
      {isVoiceLibraryUnavailable ? (
        <Text
          variant="xs"
          color="glyph-error"
          className="py-6 text-center"
          data-testid="voice-sample-library-unavailable"
        >
          {t("script_project.voice.sample.library_unavailable")}
        </Text>
      ) : (
        <>
          {isSampleSlotLeft && (
            <div
              className={cn(isDisabled && "pointer-events-none opacity-60")}
              data-testid="voice-sample-drop-zone"
            >
              <FileDropZone
                text={t("script_project.voice.sample.drop_zone.label")}
                hintText={t(
                  "script_project.voice.sample.drop_zone.description"
                )}
                acceptedFileTypes={VOICE_SAMPLE_ACCEPTED_FILE_TYPES}
                rejectedFileFormatNotificationKey="upload_button_notification_audio_file_format"
                maxFileUpload={VOICE_CLONE_MAX_SAMPLES}
                onFilesSelected={onSampleFilesChosen}
              />
            </div>
          )}
          {isFindingCharacterVoice && (
            <div
              className="flex justify-center py-6"
              data-testid="voice-sample-finding-character-voice"
            >
              <LoadingIndicator size="16" />
            </div>
          )}
          {samples.length > 0 && (
            <ul
              aria-label={t("script_project.voice.sample.samples.ariaLabel")}
              className="flex max-h-96 flex-col gap-2 overflow-y-auto pr-1 scrollbar-custom"
            >
              {samples.map((sample) => (
                <li key={sample.sampleId}>
                  <VoiceSampleRow
                    sample={sample}
                    isDisabled={isDisabled}
                    isSamplePlaying={playingSampleId === sample.sampleId}
                    onPlaySample={() => onPlaySample(sample)}
                    onStopSample={onStopPlayback}
                    onRemoveSample={() => onRemoveSample(sample)}
                    data-testid={`voice-sample-row-${sample.sampleId}`}
                  />
                </li>
              ))}
            </ul>
          )}
          {isSpeechMeterShown && (
            <div
              className="flex flex-col gap-1.5"
              data-testid="voice-sample-speech-meter"
            >
              <LinearProgress
                className="w-full"
                value={Math.min(
                  usableSpeechSeconds,
                  VOICE_CLONE_MIN_SPEECH_SECONDS
                )}
                totalValue={VOICE_CLONE_MIN_SPEECH_SECONDS}
              />
              <Text variant="2xs" color="glyph-tertiary">
                {hasEnoughSpeechToClone
                  ? t("script_project.voice.sample.speech_meter.enough")
                  : t("script_project.voice.sample.speech_meter.progress", {
                      seconds: Math.round(usableSpeechSeconds),
                      neededSeconds: VOICE_CLONE_MIN_SPEECH_SECONDS
                    })}
              </Text>
            </div>
          )}
          <Checkbox
            inputId={consentCheckboxInputId}
            isChecked={isConsentGiven}
            onChange={(event) => onConsentChange(event.target.checked)}
            disabled={isDisabled}
            label={t("script_project.voice.sample.consent.label")}
          />
          <div className="flex">
            <MainButton
              size="sm"
              colorScheme="primary"
              isDisabled={isCloneVoiceButtonDisabled}
              loading={isCloneVoiceRequestPending}
              onPress={onCloneVoice}
              data-testid="voice-sample-create"
            >
              <span className="flex items-center gap-1.5">
                {t("script_project.voice.sample.create_button.label")}
                {cloneVoiceCreditCost !== null && (
                  <CreditCoin
                    count={cloneVoiceCreditCost}
                    isFree={cloneVoiceCreditCost === 0}
                    disabled={isCloneVoiceButtonDisabled}
                    marginLeft
                    monochrome
                  />
                )}
              </span>
            </MainButton>
          </div>
          {isCloneRefusalShown && (
            <Text
              variant="xs"
              color="glyph-error"
              data-testid="voice-sample-clone-refused"
            >
              {t("script_project.voice.sample.clone_refused", {
                reasons: cloneRefusalReasons.join("; ")
              })}
            </Text>
          )}
          {failedRequestMessage && (
            <Text variant="xs" color="glyph-error">
              {failedRequestMessage}
            </Text>
          )}
          {hasClonedVoice && (
            <RadioGroup
              aria-label={t(
                "script_project.voice.sample.cloned_voice.ariaLabel"
              )}
              value={
                isClonedVoiceChosenForCharacter
                  ? CLONED_VOICE_RADIO_VALUE
                  : null
              }
              onChange={onChooseClonedVoice}
              isDisabled={isDisabled || isCloneVoiceRequestPending}
            >
              <VoiceRadioCard
                value={CLONED_VOICE_RADIO_VALUE}
                title={t("script_project.voice.sample.cloned_voice.title", {
                  name: characterName
                })}
                subtitle={t(
                  "script_project.voice.sample.cloned_voice.subtitle"
                )}
                isPreviewPlaying={isClonedVoicePlaying}
                playPreviewAriaLabel={t(
                  "script_project.voice.sample.play_cloned_voice_button.ariaLabel",
                  { name: characterName }
                )}
                stopPreviewAriaLabel={t(
                  "script_project.voice.stop_voice_button.ariaLabel"
                )}
                onPlayPreview={onPlayClonedVoice}
                onStopPreview={onStopPlayback}
                data-testid="voice-sample-cloned-voice"
              />
            </RadioGroup>
          )}
        </>
      )}
    </div>
  );
};
