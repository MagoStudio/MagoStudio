import {
  useCreateCloneVoiceDraft,
  useUploadVoiceSample
} from "@domains/voiceLibrary/useVoiceClone";
import { useRef, useState } from "react";

import { InFlightVoiceSampleUpload } from "../utils/inFlightVoiceSampleUpload";
import { VOICE_CLONE_MAX_SAMPLES } from "../utils/voiceCloneLimits";

export const useVoiceSampleUploads = ({
  characterName,
  voiceAssetId,
  storedSampleCount,
  onCloneVoiceDraftCreated
}: {
  characterName: string;
  voiceAssetId: string | null;
  storedSampleCount: number;
  onCloneVoiceDraftCreated: (draftVoiceAssetId: string) => void;
}) => {
  const createCloneVoiceDraft = useCreateCloneVoiceDraft();
  const uploadVoiceSample = useUploadVoiceSample();
  const [inFlightUploads, setInFlightUploads] = useState<
    InFlightVoiceSampleUpload[]
  >([]);
  const [sampleUploadError, setSampleUploadError] = useState<unknown>(null);
  const pendingDraftCreationRef = useRef<Promise<string> | null>(null);
  const nextUploadNumberRef = useRef(1);

  const updateInFlightUpload = (
    uploadId: string,
    uploadChanges: Partial<InFlightVoiceSampleUpload>
  ) =>
    setInFlightUploads((currentUploads) =>
      currentUploads.map((upload) =>
        upload.uploadId === uploadId ? { ...upload, ...uploadChanges } : upload
      )
    );

  const resolveCloneVoiceAssetId = () => {
    if (voiceAssetId) return Promise.resolve(voiceAssetId);
    pendingDraftCreationRef.current ??= createCloneVoiceDraft
      .mutateAsync({ name: characterName })
      .then((draftVoice) => {
        onCloneVoiceDraftCreated(draftVoice.asset_id);
        return draftVoice.asset_id;
      })
      .catch((err: unknown) => {
        pendingDraftCreationRef.current = null;
        throw err;
      });
    return pendingDraftCreationRef.current;
  };

  const uploadSampleFile = async (uploadId: string, file: File) => {
    try {
      const cloneVoiceAssetId = await resolveCloneVoiceAssetId();
      await uploadVoiceSample.mutateAsync({
        voiceAssetId: cloneVoiceAssetId,
        file,
        onSampleReserved: (sampleAssetId) =>
          updateInFlightUpload(uploadId, { sampleAssetId }),
        onSampleFileStored: () =>
          updateInFlightUpload(uploadId, { phase: "listening" })
      });
    } catch (err) {
      setSampleUploadError(err);
    } finally {
      setInFlightUploads((currentUploads) =>
        currentUploads.filter((upload) => upload.uploadId !== uploadId)
      );
    }
  };

  const addSampleFiles = (files: File[]) => {
    const remainingSampleSlots =
      VOICE_CLONE_MAX_SAMPLES - storedSampleCount - inFlightUploads.length;
    const uploads = files.slice(0, remainingSampleSlots).map((file) => {
      const uploadNumber = nextUploadNumberRef.current;
      nextUploadNumberRef.current += 1;
      return {
        file,
        upload: {
          uploadId: `voice-sample-upload-${uploadNumber}`,
          fileName: file.name,
          phase: "uploading" as const,
          sampleAssetId: null
        }
      };
    });
    setSampleUploadError(null);
    setInFlightUploads((currentUploads) => [
      ...currentUploads,
      ...uploads.map(({ upload }) => upload)
    ]);
    uploads.forEach(
      ({ file, upload }) => void uploadSampleFile(upload.uploadId, file)
    );
  };

  return { inFlightUploads, addSampleFiles, sampleUploadError };
};
