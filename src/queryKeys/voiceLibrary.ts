import type { VoiceLibraryFilterParams } from "@domains/voiceLibrary/utils/toVoiceLibraryFilterParams";

export const voiceLibrary = {
  all: ["voiceLibrary"] as const,
  byFilters: (languageCode: string, filterParams: VoiceLibraryFilterParams) =>
    [...voiceLibrary.all, languageCode, filterParams] as const,
  voice: (voiceAssetId: string) =>
    [...voiceLibrary.all, "voice", voiceAssetId] as const
};

export const voicePreviewUrl = {
  all: ["voicePreviewUrl"] as const,
  byVoiceId: (voiceId: string) => [...voicePreviewUrl.all, voiceId] as const,
  byLibraryVoice: (voiceAssetId: string, providerVoiceId: string) =>
    [...voicePreviewUrl.all, "library", voiceAssetId, providerVoiceId] as const
};
