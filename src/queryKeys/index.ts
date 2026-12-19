import { magoState, version } from "./app";
import {
  assetLibraryItems,
  assetPrompt,
  assetPromptGeneratedInCloud,
  imageAsset,
  imageAssetBatch,
  measuredImageSize,
  referenceAudioClip,
  videoAsset,
  videoDurationSeconds,
  videoHasAudioTrack
} from "./asset";
import {
  bulkRendersRunDetail,
  bulkRendersRunProgress,
  bulkRendersRuns,
  bulkRendersRunSteps
} from "./bulkRendersRun";
import { balance, prices } from "./payment";
import { planDetail, planProgress, planSteps, plans } from "./plan";
import {
  homepage,
  project,
  projectList,
  projectStats,
  projects,
  timelineList
} from "./project";
import { queue } from "./queue";
import { autoPrompt, draftRenderOptions, img2imgStatus } from "./render";
import {
  projectCut,
  projectScriptVersions,
  projectSoundtrack,
  projectState,
  scriptChatMessages,
  sheetImageInputs
} from "./scriptProject";
import { cachedShortFile, shorts, shortVideoFile } from "./shorts";
import { voiceLibrary, voicePreviewUrl } from "./voiceLibrary";

export const queryKeys = {
  project,
  projects,
  projectList,
  homepage,
  projectStats,
  timelineList,
  projectState,
  projectScriptVersions,
  projectCut,
  projectSoundtrack,
  sheetImageInputs,
  scriptChatMessages,
  shorts,
  shortVideoFile,
  cachedShortFile,
  queue,
  balance,
  prices,
  plans,
  bulkRendersRuns,
  bulkRendersRunProgress,
  bulkRendersRunSteps,
  bulkRendersRunDetail,
  planProgress,
  planSteps,
  planDetail,
  videoAsset,
  videoDurationSeconds,
  videoHasAudioTrack,
  imageAsset,
  assetPrompt,
  assetPromptGeneratedInCloud,
  imageAssetBatch,
  measuredImageSize,
  referenceAudioClip,
  assetLibraryItems,
  img2imgStatus,
  autoPrompt,
  draftRenderOptions,
  magoState,
  version,
  voiceLibrary,
  voicePreviewUrl
} as const;
