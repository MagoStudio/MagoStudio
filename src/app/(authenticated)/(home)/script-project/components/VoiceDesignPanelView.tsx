import { Checkbox } from "@components/Checkbox";
import { LoadingIndicator } from "@components/LoadingIndicator";
import { MainButton } from "@components/MainButton";
import { Text } from "@components/Text";
import { Textarea } from "@components/Textarea";
import { VoiceDesignPreview, VoiceDesignVersion } from "@schemas/voiceLibrary";
import { RadioGroup } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { VoiceDesignDescriptionLengthProblem } from "./utils/findVoiceDesignDescriptionLengthProblem";
import {
  ELEVENLABS_MAX_DESCRIPTION_CHARS,
  ELEVENLABS_MIN_DESCRIPTION_CHARS
} from "./utils/voiceDesignDescriptionLimits";
import { VoiceRadioCard } from "./VoiceRadioCard";

export type VoiceDesignPanelViewProps = {
  description: string;
  descriptionLengthProblem: VoiceDesignDescriptionLengthProblem | null;
  isDisabled: boolean;
  isFindingCharacterDesign: boolean;
  isGenerateVoicesButtonDisabled: boolean;
  isGenerateVoicesRequestPending: boolean;
  isEnhanceSelected: boolean;
  failedRequestMessage: string | null;
  versions: VoiceDesignVersion[];
  isPinnedPreviewSelectedForCharacter: boolean;
  isChooseVoiceRequestPending: boolean;
  choosingGeneratedVoiceId: string | null;
  playingGeneratedVoiceId: string | null;
  onDescriptionChange: (description: string) => void;
  onEnhanceSelectedChange: (isEnhanceSelected: boolean) => void;
  onGenerateVoices: () => void;
  onPlayPreview: (preview: VoiceDesignPreview) => void;
  onStopPreview: () => void;
  onChooseVoice: (
    version: VoiceDesignVersion,
    preview: VoiceDesignPreview
  ) => void;
};

export const VoiceDesignPanelView = ({
  description,
  descriptionLengthProblem,
  isDisabled,
  isFindingCharacterDesign,
  isGenerateVoicesButtonDisabled,
  isGenerateVoicesRequestPending,
  isEnhanceSelected,
  failedRequestMessage,
  versions,
  isPinnedPreviewSelectedForCharacter,
  isChooseVoiceRequestPending,
  choosingGeneratedVoiceId,
  playingGeneratedVoiceId,
  onDescriptionChange,
  onEnhanceSelectedChange,
  onGenerateVoices,
  onPlayPreview,
  onStopPreview,
  onChooseVoice
}: VoiceDesignPanelViewProps) => {
  const { t } = useTranslation();
  const isDescriptionLengthProblemShown =
    !!description && descriptionLengthProblem !== null;
  const chosenPreviewGeneratedVoiceId = isPinnedPreviewSelectedForCharacter
    ? (versions
        .flatMap((version) => version.previews)
        .find((preview) => preview.pinned)?.generated_voice_id ?? null)
    : null;

  const chooseVoiceByGeneratedVoiceId = (generatedVoiceId: string) => {
    const chosenVersion = versions.find((version) =>
      version.previews.some(
        (preview) => preview.generated_voice_id === generatedVoiceId
      )
    );
    const chosenPreview = chosenVersion?.previews.find(
      (preview) => preview.generated_voice_id === generatedVoiceId
    );
    if (!chosenVersion || !chosenPreview) return;
    onChooseVoice(chosenVersion, chosenPreview);
    onPlayPreview(chosenPreview);
  };

  return (
    <div
      className="flex flex-col gap-3 rounded-xl border border-element-primary bg-surface-primary p-3"
      data-testid="voice-design-panel"
    >
      <label className="flex flex-col gap-1.5">
        <Text variant="xs" weight="semibold">
          {t("script_project.voice.design.description.label")}
        </Text>
        <Text variant="2xs" color="glyph-tertiary">
          {t("script_project.voice.design.description.hint", {
            min: ELEVENLABS_MIN_DESCRIPTION_CHARS,
            max: ELEVENLABS_MAX_DESCRIPTION_CHARS
          })}
        </Text>
        <Textarea
          rows={3}
          className="h-[120px]"
          value={description}
          placeholder={t("script_project.voice.design.description.placeholder")}
          onChange={(event) => onDescriptionChange(event.target.value)}
          disabled={isDisabled}
          severity={isDescriptionLengthProblemShown ? "error" : undefined}
          data-testid="voice-design-description"
        />
        {isDescriptionLengthProblemShown && (
          <Text
            variant="2xs"
            color="glyph-error"
            data-testid="voice-design-description-error"
          >
            {descriptionLengthProblem === "tooShort"
              ? t("script_project.voice.design.description.too_short")
              : t("script_project.voice.design.description.too_long")}
          </Text>
        )}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <MainButton
          size="sm"
          colorScheme="primary"
          isDisabled={isGenerateVoicesButtonDisabled}
          loading={isGenerateVoicesRequestPending}
          onPress={onGenerateVoices}
          data-testid="voice-design-generate"
        >
          {t("script_project.voice.design.generate_button.label")}
        </MainButton>
        <Checkbox
          isChecked={isEnhanceSelected}
          onChange={(event) => onEnhanceSelectedChange(event.target.checked)}
          disabled={isDisabled}
          label={t("script_project.voice.design.enhance.label")}
        />
      </div>
      {failedRequestMessage && (
        <Text variant="xs" color="glyph-error">
          {failedRequestMessage}
        </Text>
      )}
      <RadioGroup
        aria-label={t("script_project.voice.design.previews.ariaLabel")}
        value={chosenPreviewGeneratedVoiceId}
        onChange={chooseVoiceByGeneratedVoiceId}
        isDisabled={isDisabled || isChooseVoiceRequestPending}
        className="flex max-h-96 flex-col gap-2 overflow-y-auto pr-1 scrollbar-custom"
      >
        {isFindingCharacterDesign && (
          <div
            className="flex justify-center py-6"
            data-testid="voice-design-finding-character-design"
          >
            <LoadingIndicator size="16" />
          </div>
        )}
        {[...versions].reverse().map((version) => (
          <section
            key={version.asset_id}
            className="flex flex-col gap-2 rounded-lg border border-element-primary bg-surface-secondary p-3"
            data-testid={`voice-design-version-${version.number}`}
          >
            <div className="flex items-center gap-2">
              <Text variant="xs" weight="semibold">
                {t("script_project.voice.design.version.label", {
                  number: version.number
                })}
              </Text>
              {version.status === "pending" && (
                <>
                  <LoadingIndicator size="16" />
                  <Text variant="2xs" color="glyph-tertiary">
                    {t("script_project.voice.design.version.generating")}
                  </Text>
                </>
              )}
            </div>
            <Text variant="2xs" color="glyph-tertiary">
              {version.description}
            </Text>
            {version.status === "failed" && (
              <Text variant="2xs" color="glyph-error">
                {t("script_project.voice.design.version.failed", {
                  error: version.error ?? ""
                })}
              </Text>
            )}
            {version.previews.map((preview, index) => (
              <VoiceRadioCard
                key={preview.generated_voice_id}
                value={preview.generated_voice_id}
                title={t("script_project.voice.design.preview.label", {
                  number: index + 1
                })}
                isChoosingVoice={
                  isChooseVoiceRequestPending &&
                  choosingGeneratedVoiceId === preview.generated_voice_id
                }
                isPreviewPlaying={
                  playingGeneratedVoiceId === preview.generated_voice_id
                }
                playPreviewAriaLabel={t(
                  "script_project.voice.design.play_preview_button.ariaLabel",
                  { number: index + 1 }
                )}
                stopPreviewAriaLabel={t(
                  "script_project.voice.stop_voice_button.ariaLabel"
                )}
                onPlayPreview={() => onPlayPreview(preview)}
                onStopPreview={onStopPreview}
                data-testid={`voice-design-preview-${version.number}-${index + 1}`}
              />
            ))}
          </section>
        ))}
      </RadioGroup>
    </div>
  );
};
