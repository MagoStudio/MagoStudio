import {
  useCloneVoice,
  useFetchLibraryVoicePreviewUrl,
  useRemoveVoiceSample
} from "@domains/voiceLibrary/useVoiceClone";
import { useLibraryVoice } from "@domains/voiceLibrary/useVoiceDesign";
import { buildVoiceSignatureFromLibraryVoice } from "@domains/voiceLibrary/utils/buildVoiceSignatureFromLibraryVoice";
import { extractVoiceCloneRefusalReasons } from "@domains/voiceLibrary/utils/extractVoiceCloneRefusalReasons";
import { extractVoiceLibraryErrorMessage } from "@domains/voiceLibrary/utils/extractVoiceLibraryErrorMessage";
import { isVoiceLibraryUnavailableError } from "@domains/voiceLibrary/utils/isVoiceLibraryUnavailableError";
import { VoiceSignature } from "@schemas/scriptProject";
import { LibraryVoice } from "@schemas/voiceLibrary";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { usePlayingVoicePreviewKey } from "./hooks/usePlayingVoicePreviewKey";
import { useVoiceSampleUploads } from "./hooks/useVoiceSampleUploads";
import { buildVoiceSampleListItems } from "./utils/buildVoiceSampleListItems";
import { VoiceSampleListItem } from "./utils/voiceSampleListItem";
import { VoiceSamplePanelView } from "./VoiceSamplePanelView";

const CLONED_VOICE_SOURCE = "cloned";
const CLONED_VOICE_PLAYBACK_KEY = "cloned-voice";

export type VoiceSamplePanelProps = {
  characterName: string;
  savedLibraryVoiceAssetId: string | null;
  selectedVoiceId: string | null;
  isDisabled: boolean;
  onChooseVoice: (voiceSignature: VoiceSignature) => void;
};

export const VoiceSamplePanel = ({
  characterName,
  savedLibraryVoiceAssetId,
  selectedVoiceId,
  isDisabled,
  onChooseVoice
}: VoiceSamplePanelProps) => {
  const { t } = useTranslation();
  const playbackAudioRef = useRef<HTMLAudioElement>(null);
  const latestPlaybackRequestIdRef = useRef(0);
  const fetchLibraryVoicePreviewUrl = useFetchLibraryVoicePreviewUrl();
  const {
    playingVoicePreviewKey,
    trackVoicePreviewPlayback,
    clearPlayingVoicePreviewKey
  } = usePlayingVoicePreviewKey();
  const isClonedVoicePlaying =
    playingVoicePreviewKey === CLONED_VOICE_PLAYBACK_KEY;
  const playingSampleId = isClonedVoicePlaying ? null : playingVoicePreviewKey;
  const [draftVoiceAssetId, setDraftVoiceAssetId] = useState<string | null>(
    null
  );
  const savedVoiceQuery = useLibraryVoice(
    draftVoiceAssetId ? null : savedLibraryVoiceAssetId
  );
  const isSavedVoiceCloned =
    savedVoiceQuery.data?.source === CLONED_VOICE_SOURCE;
  const voiceAssetId =
    draftVoiceAssetId ?? (isSavedVoiceCloned ? savedLibraryVoiceAssetId : null);
  const shownVoiceQuery = useLibraryVoice(voiceAssetId);
  const libraryVoice =
    shownVoiceQuery.data?.source === CLONED_VOICE_SOURCE
      ? shownVoiceQuery.data
      : undefined;
  const storedSamples = libraryVoice?.samples ?? [];
  const isFindingCharacterVoice =
    (!!savedLibraryVoiceAssetId &&
      !draftVoiceAssetId &&
      savedVoiceQuery.isPending) ||
    (!!voiceAssetId && shownVoiceQuery.isPending);

  const { inFlightUploads, addSampleFiles, sampleUploadError } =
    useVoiceSampleUploads({
      characterName,
      voiceAssetId,
      storedSampleCount: storedSamples.length,
      onCloneVoiceDraftCreated: setDraftVoiceAssetId
    });
  const removeVoiceSample = useRemoveVoiceSample();
  const chooseClonedVoice = (clonedVoice: LibraryVoice) => {
    const clonedVoiceSignature =
      buildVoiceSignatureFromLibraryVoice(clonedVoice);
    if (clonedVoiceSignature) onChooseVoice(clonedVoiceSignature);
  };
  const cloneVoice = useCloneVoice({ onCloned: chooseClonedVoice });

  const [editedConsent, setEditedConsent] = useState<boolean | null>(null);
  const isConsentGiven = editedConsent ?? !!libraryVoice?.consent;
  const [storedSampleIdsAtLastClone, setStoredSampleIdsAtLastClone] = useState<
    string | null
  >(null);
  const [hasSampleListChangedSinceOpen, setHasSampleListChangedSinceOpen] =
    useState(false);

  const samples = buildVoiceSampleListItems({
    storedSamples,
    inFlightUploads
  });
  const storedSampleIds = storedSamples
    .map((storedSample) => storedSample.asset_id)
    .join(",");
  const hasClonedVoice = !!libraryVoice?.voice_id;
  const isClonedVoiceChosenForCharacter =
    !!libraryVoice?.voice_id && libraryVoice.voice_id === selectedVoiceId;
  const isStoredSampleListUnchangedSinceClone =
    storedSampleIdsAtLastClone !== null
      ? storedSampleIdsAtLastClone === storedSampleIds
      : hasClonedVoice && !hasSampleListChangedSinceOpen;
  const isClonedVoiceMadeFromCurrentSamples =
    inFlightUploads.length === 0 && isStoredSampleListUnchangedSinceClone;

  const cloneRefusalReasons = extractVoiceCloneRefusalReasons(cloneVoice.error);
  const isCloneRequestFailure =
    !!cloneVoice.error && cloneRefusalReasons.length === 0;
  const failedRequestError =
    sampleUploadError ??
    removeVoiceSample.error ??
    (isCloneRequestFailure ? cloneVoice.error : null);
  const failedRequestMessage = failedRequestError
    ? (extractVoiceLibraryErrorMessage(failedRequestError) ??
      t("script_project.voice.sample.request_failed"))
    : null;
  const isVoiceLibraryUnavailable = [
    savedVoiceQuery.error,
    shownVoiceQuery.error,
    sampleUploadError,
    removeVoiceSample.error,
    cloneVoice.error
  ].some(isVoiceLibraryUnavailableError);
  const cloneVoiceCreditCost = libraryVoice?.readiness?.clone_credits ?? null;

  const chooseSampleFiles = (files: File[]) => {
    setHasSampleListChangedSinceOpen(true);
    cloneVoice.reset();
    removeVoiceSample.reset();
    addSampleFiles(files);
  };

  const removeSample = (sample: VoiceSampleListItem) => {
    if (!voiceAssetId) return;
    setHasSampleListChangedSinceOpen(true);
    cloneVoice.reset();
    removeVoiceSample.mutate({
      voiceAssetId,
      sampleAssetId: sample.sampleId
    });
  };

  const playAudioFromStart = async (audioUrl: string): Promise<boolean> => {
    const playbackAudio = playbackAudioRef.current;
    if (!playbackAudio) return false;
    playbackAudio.src = audioUrl;
    playbackAudio.currentTime = 0;
    try {
      await playbackAudio.play();
      return true;
    } catch {
      playbackAudio.pause();
      return false;
    }
  };

  const playSample = (sample: VoiceSampleListItem) => {
    const samplePlaybackUrl = sample.playbackUrl;
    if (!samplePlaybackUrl) return;
    latestPlaybackRequestIdRef.current += 1;
    void trackVoicePreviewPlayback(sample.sampleId, () =>
      playAudioFromStart(samplePlaybackUrl)
    );
  };

  const startClonedVoicePlayback = async (): Promise<boolean> => {
    if (!libraryVoice?.voice_id) return false;
    latestPlaybackRequestIdRef.current += 1;
    const playbackRequestId = latestPlaybackRequestIdRef.current;
    const isLatestPlaybackRequest = () =>
      playbackRequestId === latestPlaybackRequestIdRef.current;
    try {
      const clonedVoicePreviewUrl =
        libraryVoice.preview_url ??
        (await fetchLibraryVoicePreviewUrl({
          voiceAssetId: libraryVoice.asset_id,
          providerVoiceId: libraryVoice.voice_id
        }));
      if (!isLatestPlaybackRequest()) return false;
      return await playAudioFromStart(clonedVoicePreviewUrl);
    } catch {
      if (isLatestPlaybackRequest()) playbackAudioRef.current?.pause();
      return false;
    }
  };

  const playClonedVoice = () =>
    void trackVoicePreviewPlayback(
      CLONED_VOICE_PLAYBACK_KEY,
      startClonedVoicePlayback
    );

  const stopPlayback = () => {
    latestPlaybackRequestIdRef.current += 1;
    const playbackAudio = playbackAudioRef.current;
    if (playbackAudio) {
      playbackAudio.pause();
      playbackAudio.currentTime = 0;
    }
    clearPlayingVoicePreviewKey();
  };

  const startCloningVoice = () => {
    if (!voiceAssetId) return;
    const storedSampleIdsBeingCloned = storedSampleIds;
    cloneVoice.mutate(
      { voiceAssetId },
      {
        onSuccess: () =>
          setStoredSampleIdsAtLastClone(storedSampleIdsBeingCloned)
      }
    );
  };

  return (
    <>
      <VoiceSamplePanelView
        characterName={characterName}
        samples={samples}
        isConsentGiven={isConsentGiven}
        isDisabled={isDisabled}
        isVoiceLibraryUnavailable={isVoiceLibraryUnavailable}
        isFindingCharacterVoice={isFindingCharacterVoice}
        isCloneVoiceRequestPending={cloneVoice.isPending}
        cloneVoiceCreditCost={cloneVoiceCreditCost}
        hasClonedVoice={hasClonedVoice}
        isClonedVoiceChosenForCharacter={isClonedVoiceChosenForCharacter}
        isClonedVoiceMadeFromCurrentSamples={
          isClonedVoiceMadeFromCurrentSamples
        }
        cloneRefusalReasons={cloneRefusalReasons}
        failedRequestMessage={failedRequestMessage}
        playingSampleId={playingSampleId}
        isClonedVoicePlaying={isClonedVoicePlaying}
        onSampleFilesChosen={chooseSampleFiles}
        onPlaySample={playSample}
        onStopPlayback={stopPlayback}
        onRemoveSample={removeSample}
        onConsentChange={setEditedConsent}
        onCloneVoice={startCloningVoice}
        onChooseClonedVoice={() => {
          if (libraryVoice) chooseClonedVoice(libraryVoice);
        }}
        onPlayClonedVoice={playClonedVoice}
      />
      <audio
        ref={playbackAudioRef}
        preload="none"
        onEnded={clearPlayingVoicePreviewKey}
        onError={clearPlayingVoicePreviewKey}
      />
    </>
  );
};
