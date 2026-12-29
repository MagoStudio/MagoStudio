export const LOCAL_STORY_FEEDBACK_CODES = [
  "rephrase",
  "makingChanges",
  "noApproval",
  "unattachedImage",
  "attachedOnly",
  "removedScene",
  "noLaterStage",
  "sceneOrder",
  "position",
  "duplicate",
  "unknownToken",
  "unlock",
  "imageVersion",
  "castReference",
  "hiddenScene",
  "unavailable",
  "locked",
  "unknownMember",
  "take",
  "lastScene",
  "interrupted",
  "stylePicks",
  "stylePicksWithUnused"
] as const;
export type LocalStoryFeedback = {
  code: (typeof LOCAL_STORY_FEEDBACK_CODES)[number];
  scene?: number;
  token?: string;
  styleImageCount?: number;
  styleImagesPerPicture?: number;
  picks?: string;
  unusedImages?: string;
};
