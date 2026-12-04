import axios from "axios";

export const extractVoiceLibraryErrorMessage = (
  error: unknown
): string | undefined => {
  if (!axios.isAxiosError(error)) return undefined;
  const message = error.response?.data?.message;
  return typeof message === "string" && message.length > 0
    ? message
    : undefined;
};
