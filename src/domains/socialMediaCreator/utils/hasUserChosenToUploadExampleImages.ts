import { splitScriptChatMessage } from "@domains/scriptProject/utils/splitScriptChatMessage";
import { ScriptChatMessageRow } from "@schemas/scriptProject";

import { UPLOAD_EXAMPLE_IMAGES_CHOICE } from "../constants";

export const isUploadExampleImagesChoice = (userText: string) => {
  const normalizedUserText = userText.trim().toLowerCase();
  const normalizedChoice = UPLOAD_EXAMPLE_IMAGES_CHOICE.toLowerCase();
  return (
    normalizedUserText === normalizedChoice ||
    normalizedUserText.endsWith(`: ${normalizedChoice}`)
  );
};

export const hasUserChosenToUploadExampleImages = (
  rows: ScriptChatMessageRow[]
) =>
  rows.some(
    (row) =>
      row.role === "user" &&
      isUploadExampleImagesChoice(splitScriptChatMessage(row.content).userText)
  );
