import { resolveVoiceUploadContentType } from "@domains/scriptProject/utils/resolveVoiceUploadContentType";
import {
  LibraryVoice,
  VoiceCloneReadiness,
  VoiceSample
} from "@schemas/voiceLibrary";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { deleteVoiceSample } from "../api/deleteVoiceSample";
import { postVoiceSample } from "../api/postVoiceSample";
import { putVoiceSampleConfirmation } from "../api/putVoiceSampleConfirmation";
import { putVoiceSampleFile } from "../api/putVoiceSampleFile";

const withConfirmedSample = (
  voice: LibraryVoice | undefined,
  confirmedSample: VoiceSample,
  readiness: VoiceCloneReadiness | null | undefined
): LibraryVoice | undefined => {
  if (!voice) return voice;
  const samplesWithoutConfirmedOne = (voice.samples ?? []).filter(
    (sample) => sample.asset_id !== confirmedSample.asset_id
  );
  return {
    ...voice,
    samples: [...samplesWithoutConfirmedOne, confirmedSample],
    readiness: readiness ?? voice.readiness
  };
};

const uploadVoiceSample = async ({
  voiceAssetId,
  file,
  onSampleReserved,
  onSampleFileStored
}: {
  voiceAssetId: string;
  file: File;
  onSampleReserved?: (sampleAssetId: string) => void;
  onSampleFileStored?: () => void;
}) => {
  const contentType = resolveVoiceUploadContentType(file);
  if (!contentType) throw new Error(`Unsupported audio file: ${file.name}`);
  const reserved = await postVoiceSample({
    voiceAssetId,
    fileName: file.name,
    contentType
  });
  const sampleAssetId = reserved.sample.asset_id;
  onSampleReserved?.(sampleAssetId);
  try {
    await putVoiceSampleFile({
      uploadUrl: reserved.upload_url,
      file,
      contentType
    });
  } catch (err) {
    void deleteVoiceSample({ voiceAssetId, sampleAssetId }).catch(
      () => undefined
    );
    throw err;
  }
  onSampleFileStored?.();
  return putVoiceSampleConfirmation({ voiceAssetId, sampleAssetId });
};

export const useUploadVoiceSample = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: uploadVoiceSample,
    onSuccess: (confirmed, { voiceAssetId }) => {
      queryClient.setQueryData<LibraryVoice>(
        queryKeys.voiceLibrary.voice(voiceAssetId),
        (voice) =>
          withConfirmedSample(voice, confirmed.sample, confirmed.readiness)
      );
    }
  });
};
