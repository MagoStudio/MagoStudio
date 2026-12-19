import { isAxiosError } from "axios";

const HTTP_BAD_REQUEST = 400;
const RUN_NO_LONGER_PAUSED_MESSAGE_PREFIX = "Can only resume PAUSED plans";

export const isResumeRefusedBecauseRunIsNoLongerPaused = (
  error: unknown
): boolean => {
  if (!isAxiosError(error)) return false;
  if (error.response?.status !== HTTP_BAD_REQUEST) return false;
  const responseBody: unknown = error.response.data;
  if (typeof responseBody !== "object" || responseBody === null) return false;
  const message = (responseBody as Record<string, unknown>).message;
  return (
    typeof message === "string" &&
    message.startsWith(RUN_NO_LONGER_PAUSED_MESSAGE_PREFIX)
  );
};
