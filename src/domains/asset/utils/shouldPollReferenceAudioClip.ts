import { FetchedReferenceAudioClip } from "../api/getReferenceAudioClip";

export const shouldPollReferenceAudioClip = ({
  fetchedClip,
  isUploadInProgress
}: {
  fetchedClip: FetchedReferenceAudioClip | undefined;
  isUploadInProgress: boolean;
}): boolean => {
  if (isUploadInProgress) return true;
  if (!fetchedClip?.isFileOnStorage) return false;
  return fetchedClip.asset.data.status === "processing";
};
