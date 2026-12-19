import { useReusableLibraryVoices } from "@domains/voiceLibrary/useReusableLibraryVoices";
import { useFetchLibraryVoicePreviewUrl } from "@domains/voiceLibrary/useVoiceClone";
import { buildVoiceSignatureFromLibraryVoice } from "@domains/voiceLibrary/utils/buildVoiceSignatureFromLibraryVoice";
import { VoiceSignature } from "@schemas/scriptProject";
import { LibraryVoice } from "@schemas/voiceLibrary";
import { useRef } from "react";

import { usePlayingVoicePreviewKey } from "./hooks/usePlayingVoicePreviewKey";
import { MyVoicesPanelView } from "./MyVoicesPanelView";

type Props = {
  selectedLibraryVoiceAssetId: string | null;
  isInitialVoiceSourceModeLoading: boolean;
  isDisabled: boolean;
  onChooseVoice: (voiceSignature: VoiceSignature) => void;
};

export const MyVoicesPanel = ({
  selectedLibraryVoiceAssetId,
  isInitialVoiceSourceModeLoading,
  isDisabled,
  onChooseVoice
}: Props) => {
  const previewAudioRef = useRef<HTMLAudioElement>(null);
  const latestPlaybackRequestIdRef = useRef(0);
  const fetchLibraryVoicePreviewUrl = useFetchLibraryVoicePreviewUrl();
  const {
    reusableLibraryVoices,
    areReusableLibraryVoicesLoading,
    didReusableLibraryVoicesRequestFail
  } = useReusableLibraryVoices();
  const {
    playingVoicePreviewKey: playingLibraryVoiceAssetId,
    trackVoicePreviewPlayback,
    clearPlayingVoicePreviewKey
  } = usePlayingVoicePreviewKey();

  const startLibraryVoicePreviewPlayback = async (
    libraryVoice: LibraryVoice
  ): Promise<boolean> => {
    const previewAudio = previewAudioRef.current;
    if (!previewAudio || !libraryVoice.voice_id) return false;
    latestPlaybackRequestIdRef.current += 1;
    const playbackRequestId = latestPlaybackRequestIdRef.current;
    const isLatestPlaybackRequest = () =>
      playbackRequestId === latestPlaybackRequestIdRef.current;
    try {
      const previewUrl =
        libraryVoice.preview_url ??
        (await fetchLibraryVoicePreviewUrl({
          voiceAssetId: libraryVoice.asset_id,
          providerVoiceId: libraryVoice.voice_id
        }));
      if (!isLatestPlaybackRequest()) return false;
      previewAudio.src = previewUrl;
      previewAudio.currentTime = 0;
      await previewAudio.play();
      return true;
    } catch {
      if (isLatestPlaybackRequest()) previewAudio.pause();
      return false;
    }
  };

  const playLibraryVoicePreview = (libraryVoice: LibraryVoice) =>
    void trackVoicePreviewPlayback(libraryVoice.asset_id, () =>
      startLibraryVoicePreviewPlayback(libraryVoice)
    );

  const stopLibraryVoicePreview = () => {
    latestPlaybackRequestIdRef.current += 1;
    const previewAudio = previewAudioRef.current;
    if (previewAudio) {
      previewAudio.pause();
      previewAudio.currentTime = 0;
    }
    clearPlayingVoicePreviewKey();
  };

  const chooseLibraryVoice = (libraryVoice: LibraryVoice) => {
    const chosenVoiceSignature =
      buildVoiceSignatureFromLibraryVoice(libraryVoice);
    if (chosenVoiceSignature) onChooseVoice(chosenVoiceSignature);
  };

  return (
    <>
      <MyVoicesPanelView
        libraryVoices={reusableLibraryVoices}
        isLoadingLibraryVoices={
          areReusableLibraryVoicesLoading || isInitialVoiceSourceModeLoading
        }
        didLibraryVoicesRequestFail={didReusableLibraryVoicesRequestFail}
        selectedLibraryVoiceAssetId={selectedLibraryVoiceAssetId}
        playingLibraryVoiceAssetId={playingLibraryVoiceAssetId}
        isDisabled={isDisabled}
        onSelectLibraryVoice={chooseLibraryVoice}
        onPlayLibraryVoicePreview={playLibraryVoicePreview}
        onStopLibraryVoicePreview={stopLibraryVoicePreview}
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
