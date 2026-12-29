const STOP_BEFORE_RENDERING_SENTENCE =
  "I'll stop before rendering the scenes and wait for your go-ahead.";

export const removeStopBeforeRenderingSentence = (messageText: string) =>
  messageText.replaceAll(` ${STOP_BEFORE_RENDERING_SENTENCE}`, "");
