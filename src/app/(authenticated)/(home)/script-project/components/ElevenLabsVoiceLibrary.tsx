import { Dropdown } from "@components/Dropdown";
import { Icon } from "@components/Icon";
import { Input } from "@components/Input";
import { LoadingIndicator } from "@components/LoadingIndicator";
import { Text } from "@components/Text";
import { usePlayVoicePreview } from "@domains/voiceLibrary/usePlayVoicePreview";
import { useVoiceLibrary } from "@domains/voiceLibrary/useVoiceLibrary";
import { formatStockVoiceTags } from "@domains/voiceLibrary/utils/formatStockVoiceTags";
import { pinSelectedStockVoice } from "@domains/voiceLibrary/utils/pinSelectedStockVoice";
import { resolveVoiceDisplayName } from "@domains/voiceLibrary/utils/resolveVoiceDisplayName";
import {
  ALL_VOICE_AGES_FILTER_KEY,
  ALL_VOICE_GENDERS_FILTER_KEY,
  VOICE_LIBRARY_AGES,
  VOICE_LIBRARY_GENDERS
} from "@domains/voiceLibrary/utils/toVoiceLibraryFilterParams";
import { StockVoice } from "@schemas/voiceLibrary";
import { cn } from "@utils";
import { useRef, useState } from "react";
import { RadioGroup } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { useDebounceValue } from "usehooks-ts";

import { usePlayingVoicePreviewKey } from "./hooks/usePlayingVoicePreviewKey";
import { VOICE_LIBRARY_LANGUAGE_CODES } from "./utils/voiceLibraryLanguageCodes";
import { VoiceRadioCard } from "./VoiceRadioCard";

const ALL_LANGUAGES_KEY = "all";
const EVERY_LANGUAGE_BACKEND_CODE = "all";
const DEFAULT_LIBRARY_LANGUAGE_CODE = "en";
const SEARCH_DEBOUNCE_MS = 400;

type Props = {
  isDisabled: boolean;
  selectedStockVoice: StockVoice | null;
  onSelectStockVoice: (stockVoice: StockVoice) => void;
};

export const ElevenLabsVoiceLibrary = ({
  isDisabled,
  selectedStockVoice,
  onSelectStockVoice
}: Props) => {
  const { t, i18n } = useTranslation();
  const previewAudioRef = useRef<HTMLAudioElement>(null);
  const { playVoicePreview, stopVoicePreview } = usePlayVoicePreview();
  const {
    playingVoicePreviewKey: playingStockVoiceId,
    trackVoicePreviewPlayback,
    clearPlayingVoicePreviewKey
  } = usePlayingVoicePreviewKey();
  const [selectedLanguageKey, setSelectedLanguageKey] = useState<string>(
    DEFAULT_LIBRARY_LANGUAGE_CODE
  );
  const [selectedGenderKey, setSelectedGenderKey] = useState(
    ALL_VOICE_GENDERS_FILTER_KEY
  );
  const [selectedAgeKey, setSelectedAgeKey] = useState(
    ALL_VOICE_AGES_FILTER_KEY
  );
  const [searchText, setSearchText] = useState("");
  const [debouncedSearchText] = useDebounceValue(
    searchText,
    SEARCH_DEBOUNCE_MS
  );
  const {
    data: voiceLibrary,
    isPending: isFirstVoiceLibraryLoad,
    isPlaceholderData: isShowingPreviousFilterResults,
    isError: didVoiceLibraryRequestFail
  } = useVoiceLibrary({
    languageCode:
      selectedLanguageKey === ALL_LANGUAGES_KEY
        ? EVERY_LANGUAGE_BACKEND_CODE
        : selectedLanguageKey,
    genderFilterKey: selectedGenderKey,
    ageFilterKey: selectedAgeKey,
    searchText: debouncedSearchText
  });
  const genderDropdownItems = [
    {
      key: ALL_VOICE_GENDERS_FILTER_KEY,
      label: t("script_project.voice.eleven_labs_library.all_genders")
    },
    ...VOICE_LIBRARY_GENDERS.map((gender) => ({
      key: gender,
      label: t(`script_project.voice.eleven_labs_library.${gender}_voices`)
    }))
  ];
  const ageDropdownItems = [
    {
      key: ALL_VOICE_AGES_FILTER_KEY,
      label: t("script_project.voice.eleven_labs_library.all_ages")
    },
    ...VOICE_LIBRARY_AGES.map((age) => ({
      key: age,
      label: t(`script_project.voice.eleven_labs_library.${age}_voices`)
    }))
  ];
  const languageDisplayNames = new Intl.DisplayNames([i18n.language], {
    type: "language"
  });
  const languageDropdownItems = [
    {
      key: ALL_LANGUAGES_KEY,
      label: t("script_project.voice.eleven_labs_library.all_languages")
    },
    ...VOICE_LIBRARY_LANGUAGE_CODES.map((languageCode) => ({
      key: languageCode,
      label: languageDisplayNames.of(languageCode) ?? languageCode
    }))
  ];
  const isVoiceLibraryLoading =
    isFirstVoiceLibraryLoad || isShowingPreviousFilterResults;
  const matchingStockVoices = voiceLibrary?.library ?? [];
  const stockVoices = pinSelectedStockVoice(
    matchingStockVoices,
    selectedStockVoice
  );
  const isVoiceLibraryUnavailable =
    !isVoiceLibraryLoading &&
    (didVoiceLibraryRequestFail || !!voiceLibrary?.library_error) &&
    matchingStockVoices.length === 0;
  const hasNoMatchingVoices =
    !isVoiceLibraryLoading &&
    !isVoiceLibraryUnavailable &&
    matchingStockVoices.length === 0;

  const playStockVoicePreview = (stockVoice: StockVoice) => {
    const previewAudio = previewAudioRef.current;
    if (!previewAudio) return;
    void trackVoicePreviewPlayback(stockVoice.voice_id, () =>
      playVoicePreview(previewAudio, {
        voiceId: stockVoice.voice_id,
        providerPreviewUrl: stockVoice.preview_url
      })
    );
  };

  const stopStockVoicePreview = () => {
    const previewAudio = previewAudioRef.current;
    if (previewAudio) stopVoicePreview(previewAudio);
    clearPlayingVoicePreviewKey();
  };

  const selectStockVoice = (voiceId: string) => {
    const selectedStockVoice = stockVoices.find(
      (stockVoice) => stockVoice.voice_id === voiceId
    );
    if (!selectedStockVoice) return;
    onSelectStockVoice(selectedStockVoice);
    const isSelectedStockVoiceAlreadyPlaying =
      playingStockVoiceId === selectedStockVoice.voice_id;
    if (!isSelectedStockVoiceAlreadyPlaying)
      playStockVoicePreview(selectedStockVoice);
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-element-primary bg-surface-primary p-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <div className="min-w-40 flex-1">
          <Input
            type="text"
            aria-label={t(
              "script_project.voice.eleven_labs_library.search_input.ariaLabel"
            )}
            placeholder={t(
              "script_project.voice.eleven_labs_library.search_input.placeholder"
            )}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            disabled={isDisabled}
            endIcon={<Icon iconSet="16" iconName="search" />}
            data-testid="voice-library-search"
          />
        </div>
        <div className="flex items-center gap-2">
          <Dropdown
            className="w-32"
            aria-label={t(
              "script_project.voice.eleven_labs_library.age_dropdown.ariaLabel"
            )}
            items={ageDropdownItems}
            selectedKey={selectedAgeKey}
            onSelectionChange={(key) => setSelectedAgeKey(String(key))}
            isDisabled={isDisabled}
          />
          <Dropdown
            className="w-36"
            aria-label={t(
              "script_project.voice.eleven_labs_library.gender_dropdown.ariaLabel"
            )}
            items={genderDropdownItems}
            selectedKey={selectedGenderKey}
            onSelectionChange={(key) => setSelectedGenderKey(String(key))}
            isDisabled={isDisabled}
          />
          <Dropdown
            className="w-40"
            aria-label={t(
              "script_project.voice.eleven_labs_library.language_dropdown.ariaLabel"
            )}
            items={languageDropdownItems}
            selectedKey={selectedLanguageKey}
            onSelectionChange={(key) => setSelectedLanguageKey(String(key))}
            isDisabled={isDisabled}
          />
        </div>
      </div>
      <RadioGroup
        aria-label={t("script_project.voice.eleven_labs_library.title")}
        value={selectedStockVoice?.voice_id ?? null}
        onChange={selectStockVoice}
        isDisabled={isDisabled || isShowingPreviousFilterResults}
        aria-busy={isVoiceLibraryLoading}
        className={cn(
          "relative flex max-h-96 flex-col gap-1.5 overflow-y-auto pr-1 scrollbar-custom",
          isShowingPreviousFilterResults && "opacity-50"
        )}
      >
        {isVoiceLibraryLoading && (
          <div className="flex justify-center py-6">
            <LoadingIndicator size="16" />
          </div>
        )}
        {isVoiceLibraryUnavailable && (
          <Text variant="xs" color="glyph-error" className="py-6 text-center">
            {t("script_project.voice.eleven_labs_library.library_unavailable")}
          </Text>
        )}
        {hasNoMatchingVoices && (
          <Text
            variant="xs"
            color="glyph-tertiary"
            className="py-6 text-center"
          >
            {t("script_project.voice.eleven_labs_library.no_matching_voices")}
          </Text>
        )}
        {stockVoices.map((stockVoice) => {
          const stockVoiceName = resolveVoiceDisplayName(stockVoice);
          return (
            <VoiceRadioCard
              key={stockVoice.voice_id}
              value={stockVoice.voice_id}
              title={stockVoiceName}
              subtitle={formatStockVoiceTags(stockVoice.tags)}
              isPreviewPlaying={playingStockVoiceId === stockVoice.voice_id}
              playPreviewAriaLabel={t(
                "script_project.voice.eleven_labs_library.play_preview_button.ariaLabel",
                { name: stockVoiceName }
              )}
              stopPreviewAriaLabel={t(
                "script_project.voice.stop_voice_button.ariaLabel"
              )}
              onPlayPreview={() => playStockVoicePreview(stockVoice)}
              onStopPreview={stopStockVoicePreview}
              playPreviewButtonTestId={`library-voice-play-${stockVoice.voice_id}`}
            />
          );
        })}
      </RadioGroup>
      <audio
        ref={previewAudioRef}
        preload="none"
        onEnded={clearPlayingVoicePreviewKey}
        onError={clearPlayingVoicePreviewKey}
      />
    </div>
  );
};
