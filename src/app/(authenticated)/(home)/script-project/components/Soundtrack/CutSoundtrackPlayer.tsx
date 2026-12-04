import { convertSoundtrackGainDbToPlaybackVolume } from "@domains/scriptProject/utils/convertSoundtrackGainDbToPlaybackVolume";
import { useMergeRefs } from "@floating-ui/react";
import { RefObject } from "react";

type Props = {
  soundtrackUrl: string;
  isSoundtrackMuted: boolean;
  playbackGainDb: number | null;
  soundtrackPlayerRef: RefObject<HTMLAudioElement | null>;
};

export const CutSoundtrackPlayer: React.FC<Props> = ({
  soundtrackUrl,
  isSoundtrackMuted,
  playbackGainDb,
  soundtrackPlayerRef
}) => {
  const applyPlaybackVolume = (soundtrackPlayer: HTMLAudioElement | null) => {
    if (!soundtrackPlayer || playbackGainDb === null) return;
    soundtrackPlayer.volume =
      convertSoundtrackGainDbToPlaybackVolume(playbackGainDb);
  };
  const soundtrackPlayerRefWithVolume = useMergeRefs([
    soundtrackPlayerRef,
    applyPlaybackVolume
  ]);

  return (
    <audio
      ref={soundtrackPlayerRefWithVolume}
      src={soundtrackUrl}
      muted={isSoundtrackMuted}
      preload="auto"
      hidden
      data-testid="cut-timeline-soundtrack-player"
    />
  );
};
