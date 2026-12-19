import { useRef, useState } from "react";

export const usePlayingVoicePreviewKey = () => {
  const [playingVoicePreviewKey, setPlayingVoicePreviewKey] = useState<
    string | null
  >(null);
  const latestTrackedPlaybackIdRef = useRef(0);

  const trackVoicePreviewPlayback = async (
    voicePreviewKey: string,
    startVoicePreviewPlayback: () => Promise<boolean>
  ) => {
    latestTrackedPlaybackIdRef.current += 1;
    const trackedPlaybackId = latestTrackedPlaybackIdRef.current;
    setPlayingVoicePreviewKey(voicePreviewKey);
    const didVoicePreviewStartPlaying = await startVoicePreviewPlayback();
    const isLatestTrackedPlayback =
      trackedPlaybackId === latestTrackedPlaybackIdRef.current;
    if (!didVoicePreviewStartPlaying && isLatestTrackedPlayback)
      setPlayingVoicePreviewKey(null);
  };

  const clearPlayingVoicePreviewKey = () => {
    latestTrackedPlaybackIdRef.current += 1;
    setPlayingVoicePreviewKey(null);
  };

  return {
    playingVoicePreviewKey,
    trackVoicePreviewPlayback,
    clearPlayingVoicePreviewKey
  };
};
