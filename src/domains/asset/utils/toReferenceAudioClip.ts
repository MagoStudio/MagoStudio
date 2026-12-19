import { FetchedReferenceAudioClip } from "../api/getReferenceAudioClip";

export type ReferenceAudioClipRowStatus =
  | "uploading"
  | "preparing"
  | "ready"
  | "failed";

export type ReferenceAudioClip = {
  assetId: string;
  fileName: string | null;
  status: ReferenceAudioClipRowStatus;
  durationSeconds: number | null;
  failureReason: string | null;
  playableUrl: string | null;
};

export const toReferenceAudioClip = ({
  assetId,
  fetchedClip,
  hasFetchFailed,
  uploadingFileName
}: {
  assetId: string;
  fetchedClip: FetchedReferenceAudioClip | undefined;
  hasFetchFailed: boolean;
  uploadingFileName: string | undefined;
}): ReferenceAudioClip => {
  const emptyClip: ReferenceAudioClip = {
    assetId,
    fileName: null,
    status: "uploading",
    durationSeconds: null,
    failureReason: null,
    playableUrl: null
  };
  const isUploadInProgress = uploadingFileName !== undefined;
  if (isUploadInProgress) return { ...emptyClip, fileName: uploadingFileName };
  if (hasFetchFailed) return { ...emptyClip, status: "failed" };
  if (!fetchedClip) return { ...emptyClip, status: "preparing" };
  if (!fetchedClip.isFileOnStorage) return { ...emptyClip, status: "failed" };

  const { asset, playableUrl } = fetchedClip;
  const clipWithDetails: ReferenceAudioClip = {
    ...emptyClip,
    fileName: asset.name,
    durationSeconds: asset.data.duration_s ?? null,
    failureReason: asset.data.error ?? null,
    playableUrl
  };
  switch (asset.data.status) {
    case "ready":
      return { ...clipWithDetails, status: "ready" };
    case "failed":
      return { ...clipWithDetails, status: "failed" };
    case "processing":
      return { ...clipWithDetails, status: "preparing" };
    case "pending_upload":
      return { ...clipWithDetails, status: "failed" };
  }
};
