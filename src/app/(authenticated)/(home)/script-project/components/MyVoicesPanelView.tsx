import { LoadingIndicator } from "@components/LoadingIndicator";
import { Text } from "@components/Text";
import { LibraryVoice } from "@schemas/voiceLibrary";
import { RadioGroup } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { VoiceRadioCard } from "./VoiceRadioCard";

export type MyVoicesPanelViewProps = {
  libraryVoices: LibraryVoice[];
  isLoadingLibraryVoices: boolean;
  didLibraryVoicesRequestFail: boolean;
  selectedLibraryVoiceAssetId: string | null;
  playingLibraryVoiceAssetId: string | null;
  isDisabled: boolean;
  onSelectLibraryVoice: (libraryVoice: LibraryVoice) => void;
  onPlayLibraryVoicePreview: (libraryVoice: LibraryVoice) => void;
  onStopLibraryVoicePreview: () => void;
};

export const MyVoicesPanelView = ({
  libraryVoices,
  isLoadingLibraryVoices,
  didLibraryVoicesRequestFail,
  selectedLibraryVoiceAssetId,
  playingLibraryVoiceAssetId,
  isDisabled,
  onSelectLibraryVoice,
  onPlayLibraryVoicePreview,
  onStopLibraryVoicePreview
}: MyVoicesPanelViewProps) => {
  const { t } = useTranslation();
  const libraryVoiceSubtitleBySource: Partial<Record<string, string>> = {
    designed: t("script_project.voice.my_voices.designed_voice_subtitle"),
    cloned: t("script_project.voice.my_voices.cloned_voice_subtitle")
  };
  const areLibraryVoicesUnavailable =
    !isLoadingLibraryVoices && didLibraryVoicesRequestFail;
  const hasNoLibraryVoices =
    !isLoadingLibraryVoices &&
    !areLibraryVoicesUnavailable &&
    libraryVoices.length === 0;

  const selectLibraryVoiceByAssetId = (assetId: string) => {
    const selectedLibraryVoice = libraryVoices.find(
      (libraryVoice) => libraryVoice.asset_id === assetId
    );
    if (!selectedLibraryVoice) return;
    onSelectLibraryVoice(selectedLibraryVoice);
    const isSelectedLibraryVoiceAlreadyPlaying =
      playingLibraryVoiceAssetId === selectedLibraryVoice.asset_id;
    if (!isSelectedLibraryVoiceAlreadyPlaying)
      onPlayLibraryVoicePreview(selectedLibraryVoice);
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-element-primary bg-surface-primary p-3">
      <RadioGroup
        aria-label={t("script_project.voice.my_voices.title")}
        value={selectedLibraryVoiceAssetId}
        onChange={selectLibraryVoiceByAssetId}
        isDisabled={isDisabled}
        aria-busy={isLoadingLibraryVoices}
        className="flex max-h-96 flex-col gap-1.5 overflow-y-auto pr-1 scrollbar-custom"
      >
        {isLoadingLibraryVoices && (
          <div className="flex justify-center py-6">
            <LoadingIndicator size="16" />
          </div>
        )}
        {areLibraryVoicesUnavailable && (
          <Text variant="xs" color="glyph-error" className="py-6 text-center">
            {t("script_project.voice.my_voices.voices_unavailable")}
          </Text>
        )}
        {hasNoLibraryVoices && (
          <Text
            variant="xs"
            color="glyph-tertiary"
            className="py-6 text-center"
          >
            {t("script_project.voice.my_voices.no_voices")}
          </Text>
        )}
        {libraryVoices.map((libraryVoice) => {
          const libraryVoiceDisplayName =
            libraryVoice.character_name || libraryVoice.name;
          const libraryVoiceProjectNameSuffix = libraryVoice.project_name
            ? t("script_project.voice.my_voices.project_name_suffix", {
                projectName: libraryVoice.project_name
              })
            : undefined;
          return (
            <VoiceRadioCard
              key={libraryVoice.asset_id}
              value={libraryVoice.asset_id}
              title={libraryVoiceDisplayName}
              titleSuffix={libraryVoiceProjectNameSuffix}
              subtitle={libraryVoiceSubtitleBySource[libraryVoice.source ?? ""]}
              isPreviewPlaying={
                playingLibraryVoiceAssetId === libraryVoice.asset_id
              }
              playPreviewAriaLabel={t(
                "script_project.voice.my_voices.play_preview_button.ariaLabel",
                { name: libraryVoiceDisplayName }
              )}
              stopPreviewAriaLabel={t(
                "script_project.voice.stop_voice_button.ariaLabel"
              )}
              onPlayPreview={() => onPlayLibraryVoicePreview(libraryVoice)}
              onStopPreview={onStopLibraryVoicePreview}
              playPreviewButtonTestId={`my-voice-play-${libraryVoice.asset_id}`}
              data-testid={`my-voice-${libraryVoice.asset_id}`}
            />
          );
        })}
      </RadioGroup>
    </div>
  );
};
