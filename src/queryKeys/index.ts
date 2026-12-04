import { magoState, version } from "./app";
import {
  assetLibraryItems,
  assetPrompt,
  assetPromptGeneratedInCloud,
  imageAsset,
  imageAssetBatch,
  measuredImageSize,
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
import { autoPrompt, img2imgStatus } from "./render";
import {
  projectCut,
  projectScriptVersions,
  projectSoundtrack,
  projectState,
  scriptChatMessages,
  sheetImageInputs
} from "./scriptProject";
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
  assetLibraryItems,
  img2imgStatus,
  autoPrompt,
  magoState,
  version,
  voiceLibrary,
  voicePreviewUrl
} as const;
