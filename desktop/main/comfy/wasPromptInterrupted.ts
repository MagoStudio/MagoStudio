export const wasPromptInterrupted = (statusMessages: unknown): boolean =>
  Array.isArray(statusMessages) &&
  statusMessages.some(
    (message) =>
      Array.isArray(message) && message[0] === "execution_interrupted"
  );
