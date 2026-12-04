import { Layer } from "@schemas/layer";

export const findNewestTrack = (tracks: Layer[]): Layer | undefined =>
  tracks.reduce<Layer | undefined>(
    (newestTrackSoFar, track) =>
      !newestTrackSoFar ||
      new Date(track.created_at).getTime() >
        new Date(newestTrackSoFar.created_at).getTime()
        ? track
        : newestTrackSoFar,
    undefined
  );
