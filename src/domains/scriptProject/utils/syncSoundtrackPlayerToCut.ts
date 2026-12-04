const MAX_SOUNDTRACK_DRIFT_SECONDS = 0.25;

export type SyncedSoundtrackPlayer = Pick<
  HTMLMediaElement,
  "currentTime" | "duration" | "paused" | "pause" | "play"
>;

type Params = {
  soundtrackPlayer: SyncedSoundtrackPlayer | null;
  cutPlaybackSeconds: number;
  isCutPlaying: boolean;
};

export const syncSoundtrackPlayerToCut = ({
  soundtrackPlayer,
  cutPlaybackSeconds,
  isCutPlaying
}: Params) => {
  if (!soundtrackPlayer) return;

  if (!isCutPlaying) {
    soundtrackPlayer.pause();
    soundtrackPlayer.currentTime = cutPlaybackSeconds;
    return;
  }

  const isPlayheadPastSoundtrackEnd =
    Number.isFinite(soundtrackPlayer.duration) &&
    cutPlaybackSeconds >= soundtrackPlayer.duration;
  if (isPlayheadPastSoundtrackEnd) {
    soundtrackPlayer.pause();
    return;
  }

  const soundtrackDriftSeconds = Math.abs(
    soundtrackPlayer.currentTime - cutPlaybackSeconds
  );
  const isSoundtrackStarting = soundtrackPlayer.paused;
  if (
    isSoundtrackStarting ||
    soundtrackDriftSeconds > MAX_SOUNDTRACK_DRIFT_SECONDS
  )
    soundtrackPlayer.currentTime = cutPlaybackSeconds;
  if (isSoundtrackStarting) void soundtrackPlayer.play();
};
