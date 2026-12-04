const VOICE_SAMPLE_LIST_ITEM_STATUSES = [
  "uploading",
  "listening",
  "ready",
  "unreadable"
] as const;

export type VoiceSampleListItemStatus =
  (typeof VOICE_SAMPLE_LIST_ITEM_STATUSES)[number];

export type VoiceSampleListItem = {
  sampleId: string;
  fileName: string;
  status: VoiceSampleListItemStatus;
  speechSeconds: number | null;
  speakerCount: number;
  playbackUrl: string | null;
};
