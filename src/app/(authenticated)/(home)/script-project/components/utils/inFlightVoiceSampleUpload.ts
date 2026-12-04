export type InFlightVoiceSampleUpload = {
  uploadId: string;
  fileName: string;
  phase: "uploading" | "listening";
  sampleAssetId: string | null;
};
