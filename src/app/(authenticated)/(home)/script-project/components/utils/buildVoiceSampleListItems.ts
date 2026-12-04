import { VoiceSample } from "@schemas/voiceLibrary";

import { InFlightVoiceSampleUpload } from "./inFlightVoiceSampleUpload";
import {
  VoiceSampleListItem,
  VoiceSampleListItemStatus
} from "./voiceSampleListItem";

const resolveStoredSampleStatus = (
  storedSample: VoiceSample,
  inFlightUpload: InFlightVoiceSampleUpload | undefined
): VoiceSampleListItemStatus => {
  if (storedSample.status === "ready") return "ready";
  if (storedSample.status === "failed") return "unreadable";
  return inFlightUpload?.phase ?? "unreadable";
};

export const buildVoiceSampleListItems = ({
  storedSamples,
  inFlightUploads
}: {
  storedSamples: VoiceSample[];
  inFlightUploads: InFlightVoiceSampleUpload[];
}): VoiceSampleListItem[] => {
  const storedSampleAssetIds = new Set(
    storedSamples.map((storedSample) => storedSample.asset_id)
  );
  const storedSampleItems = storedSamples.map(
    (storedSample): VoiceSampleListItem => {
      const inFlightUpload = inFlightUploads.find(
        (upload) => upload.sampleAssetId === storedSample.asset_id
      );
      const status = resolveStoredSampleStatus(storedSample, inFlightUpload);
      return {
        sampleId: storedSample.asset_id,
        fileName: storedSample.name,
        status,
        speechSeconds: status === "ready" ? (storedSample.speech_s ?? 0) : null,
        speakerCount: storedSample.speakers.length,
        playbackUrl: storedSample.url ?? null
      };
    }
  );
  const uploadsNotYetStored = inFlightUploads.filter(
    (upload) =>
      !upload.sampleAssetId || !storedSampleAssetIds.has(upload.sampleAssetId)
  );
  const inFlightItems = uploadsNotYetStored.map(
    (upload): VoiceSampleListItem => ({
      sampleId: upload.sampleAssetId ?? upload.uploadId,
      fileName: upload.fileName,
      status: upload.phase,
      speechSeconds: null,
      speakerCount: 0,
      playbackUrl: null
    })
  );
  return [...storedSampleItems, ...inFlightItems];
};
