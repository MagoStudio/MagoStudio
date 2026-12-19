import { CloseButton } from "@components/CloseButton";
import { MainButton } from "@components/MainButton";
import { Switcher } from "@components/Switcher";
import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

export type VoiceSourceMode = "library" | "mine" | "design" | "sample";

type Props = {
  characterName: string;
  sheetGroupToken: string;
  voiceSourceMode: VoiceSourceMode;
  isSaveVoiceButtonDisabled: boolean;
  onVoiceSourceModeChange: (voiceSourceMode: VoiceSourceMode) => void;
  onSaveVoice: () => void;
  onClose: () => void;
  children: React.ReactNode;
};

export const CharacterVoiceDialogContent = ({
  characterName,
  sheetGroupToken,
  voiceSourceMode,
  isSaveVoiceButtonDisabled,
  onVoiceSourceModeChange,
  onSaveVoice,
  onClose,
  children
}: Props) => {
  const { t } = useTranslation();
  const voiceSourceOptions: { label: string; value: VoiceSourceMode }[] = [
    { label: t("script_project.voice.source.mine"), value: "mine" },
    { label: t("script_project.voice.source.library"), value: "library" },
    { label: t("script_project.voice.source.design"), value: "design" },
    { label: t("script_project.voice.source.sample"), value: "sample" }
  ];

  return (
    <div
      className="relative flex w-[720px] max-w-full flex-col gap-3 p-6"
      data-testid={`sheet-group-voice-dialog-${sheetGroupToken}`}
    >
      <div className="absolute right-4 top-4 z-10">
        <CloseButton onPress={onClose} />
      </div>
      <div className="flex flex-col gap-1 pr-10">
        <Text component="h4" variant="lg" weight="semibold">
          {t("script_project.voice.eleven_labs_library.title")}
        </Text>
        <Text variant="sm" color="glyph-secondary">
          {characterName}
        </Text>
      </div>
      <div data-testid={`sheet-group-voice-source-${sheetGroupToken}`}>
        <Switcher
          options={voiceSourceOptions}
          isOptionSelected={(option) => option.value === voiceSourceMode}
          onOptionClick={(option) => onVoiceSourceModeChange(option.value)}
        />
      </div>
      {children}
      <div className="flex pb-2">
        <MainButton
          size="md"
          colorScheme="primary"
          isDisabled={isSaveVoiceButtonDisabled}
          onPress={onSaveVoice}
          data-testid={`sheet-group-save-voice-${sheetGroupToken}`}
        >
          {t("script_project.voice.save_voice_button.label")}
        </MainButton>
      </div>
    </div>
  );
};
