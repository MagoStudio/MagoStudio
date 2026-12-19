import { usePlayVoicePreview } from "@domains/voiceLibrary/usePlayVoicePreview";
import {
  useDesignVoice,
  useLibraryVoice,
  usePinDesignVoice
} from "@domains/voiceLibrary/useVoiceDesign";
import { useVoiceLibrary } from "@domains/voiceLibrary/useVoiceLibrary";
import { buildVoiceSignatureFromLibraryVoice } from "@domains/voiceLibrary/utils/buildVoiceSignatureFromLibraryVoice";
import { extractVoiceLibraryErrorMessage } from "@domains/voiceLibrary/utils/extractVoiceLibraryErrorMessage";
import {
  ALL_VOICE_AGES_FILTER_KEY,
  ALL_VOICE_GENDERS_FILTER_KEY
} from "@domains/voiceLibrary/utils/toVoiceLibraryFilterParams";
import { VoiceSignature } from "@schemas/scriptProject";
import { VoiceDesignPreview, VoiceDesignVersion } from "@schemas/voiceLibrary";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { usePlayingVoicePreviewKey } from "./hooks/usePlayingVoicePreviewKey";
import { findVoiceDesignDescriptionLengthProblem } from "./utils/findVoiceDesignDescriptionLengthProblem";
import { VoiceDesignPanelView } from "./VoiceDesignPanelView";

const LIBRARY_TAB_LANGUAGE_CODE = "en";

export type VoiceDesignPanelProps = {
  characterName: string;
  characterLayerId: string;
  defaultDescription: string;
  savedLibraryVoiceAssetId: string | null;
  selectedVoiceId: string | null;
  isDisabled: boolean;
  onChooseVoice: (voiceSignature: VoiceSignature) => void;
};

export const VoiceDesignPanel = ({
  characterName,
  characterLayerId,
  defaultDescription,
  savedLibraryVoiceAssetId,
  selectedVoiceId,
  isDisabled,
  onChooseVoice
}: VoiceDesignPanelProps) => {
  const { t } = useTranslation();
  const previewAudioRef = useRef<HTMLAudioElement>(null);
  const { playVoicePreview, stopVoicePreview } = usePlayVoicePreview();
  const {
    playingVoicePreviewKey: playingGeneratedVoiceId,
    trackVoicePreviewPlayback,
    clearPlayingVoicePreviewKey
  } = usePlayingVoicePreviewKey();
  const [generatedVoiceAssetId, setGeneratedVoiceAssetId] = useState<
    string | null
  >(null);
  const savedVoiceQuery = useLibraryVoice(
    generatedVoiceAssetId ? null : savedLibraryVoiceAssetId
  );
  const voiceLibraryQuery = useVoiceLibrary({
    languageCode: LIBRARY_TAB_LANGUAGE_CODE,
    genderFilterKey: ALL_VOICE_GENDERS_FILTER_KEY,
    ageFilterKey: ALL_VOICE_AGES_FILTER_KEY,
    searchText: ""
  });
  const isSavedVoiceDesigned = savedVoiceQuery.data?.source === "designed";
  const unusedCharacterDesignAssetId =
    voiceLibraryQuery.data?.mine.find(
      (voice) =>
        voice.source === "designed" &&
        voice.character_layer_id === characterLayerId
    )?.asset_id ?? null;
  const voiceAssetId =
    generatedVoiceAssetId ??
    (isSavedVoiceDesigned
      ? savedLibraryVoiceAssetId
      : unusedCharacterDesignAssetId);
  const shownVoiceQuery = useLibraryVoice(voiceAssetId);
  const libraryVoice =
    shownVoiceQuery.data?.source === "designed"
      ? shownVoiceQuery.data
      : undefined;
  const isFindingCharacterDesign =
    (!!savedLibraryVoiceAssetId &&
      !generatedVoiceAssetId &&
      savedVoiceQuery.isPending) ||
    voiceLibraryQuery.isPending ||
    (!!voiceAssetId && shownVoiceQuery.isPending);
  const versions = libraryVoice?.design?.versions ?? [];
  const latestVersion = versions.at(-1);
  const [editedDescription, setEditedDescription] = useState<string | null>(
    null
  );
  const description =
    editedDescription ?? latestVersion?.description ?? defaultDescription;
  const [isEnhanceSelected, setIsEnhanceSelected] = useState(false);
  const designVoice = useDesignVoice();
  const pinDesignVoice = usePinDesignVoice({
    onPinned: (pinnedVoice) => {
      const pinnedVoiceSignature =
        buildVoiceSignatureFromLibraryVoice(pinnedVoice);
      if (pinnedVoiceSignature) onChooseVoice(pinnedVoiceSignature);
    }
  });

  const trimmedDescription = description.trim();
  const descriptionLengthProblem =
    findVoiceDesignDescriptionLengthProblem(description);
  const isDescriptionLengthInvalid = descriptionLengthProblem !== null;
  const isAnyVersionGenerating = versions.some(
    (version) => version.status === "pending"
  );
  const failedRequestError = designVoice.error ?? pinDesignVoice.error;
  const failedRequestMessage = failedRequestError
    ? (extractVoiceLibraryErrorMessage(failedRequestError) ??
      t("script_project.voice.design.request_failed"))
    : null;
  const isPinnedPreviewSelectedForCharacter =
    !!libraryVoice?.voice_id && libraryVoice.voice_id === selectedVoiceId;

  const generateVoices = () => {
    const request = {
      description: trimmedDescription,
      text: null,
      enhance: isEnhanceSelected
    };
    designVoice.mutate(
      voiceAssetId === null
        ? {
            voiceAssetId: null,
            name: characterName,
            characterLayerId,
            request
          }
        : { voiceAssetId, request },
      {
        onSuccess: (started) => setGeneratedVoiceAssetId(started.voice.asset_id)
      }
    );
  };

  const playPreview = (preview: VoiceDesignPreview) => {
    const previewAudio = previewAudioRef.current;
    if (!previewAudio) return;
    void trackVoicePreviewPlayback(preview.generated_voice_id, () =>
      playVoicePreview(previewAudio, {
        voiceId: preview.generated_voice_id,
        providerPreviewUrl: preview.url
      })
    );
  };

  const stopPreview = () => {
    const previewAudio = previewAudioRef.current;
    if (previewAudio) stopVoicePreview(previewAudio);
    clearPlayingVoicePreviewKey();
  };

  const chooseVoice = (
    version: VoiceDesignVersion,
    preview: VoiceDesignPreview
  ) => {
    if (!voiceAssetId) return;
    pinDesignVoice.mutate({
      voiceAssetId,
      versionAssetId: version.asset_id,
      generatedVoiceId: preview.generated_voice_id
    });
  };

  return (
    <>
      <VoiceDesignPanelView
        description={description}
        descriptionLengthProblem={descriptionLengthProblem}
        isDisabled={isDisabled}
        isFindingCharacterDesign={isFindingCharacterDesign}
        isGenerateVoicesButtonDisabled={
          isDisabled ||
          isFindingCharacterDesign ||
          isDescriptionLengthInvalid ||
          isAnyVersionGenerating
        }
        isGenerateVoicesRequestPending={designVoice.isPending}
        isEnhanceSelected={isEnhanceSelected}
        failedRequestMessage={failedRequestMessage}
        versions={versions}
        isPinnedPreviewSelectedForCharacter={
          isPinnedPreviewSelectedForCharacter
        }
        isChooseVoiceRequestPending={pinDesignVoice.isPending}
        choosingGeneratedVoiceId={
          pinDesignVoice.variables?.generatedVoiceId ?? null
        }
        onDescriptionChange={setEditedDescription}
        onEnhanceSelectedChange={setIsEnhanceSelected}
        onGenerateVoices={generateVoices}
        playingGeneratedVoiceId={playingGeneratedVoiceId}
        onPlayPreview={playPreview}
        onStopPreview={stopPreview}
        onChooseVoice={chooseVoice}
      />
      <audio
        ref={previewAudioRef}
        preload="none"
        onEnded={clearPlayingVoicePreviewKey}
        onError={clearPlayingVoicePreviewKey}
      />
    </>
  );
};
