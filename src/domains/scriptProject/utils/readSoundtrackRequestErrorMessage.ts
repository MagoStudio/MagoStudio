import axios from "axios";

/** The backend's own words for a refused soundtrack request, or null when it gave none.
 *
 * Its refusals name the cause the user can act on (no balance, prompt too long, duration out of
 * range, rate limit), most under `message` and the rate limit under `error`. */
export const readSoundtrackRequestErrorMessage = (
  error: unknown
): string | null => {
  if (!axios.isAxiosError(error)) return null;

  const body: unknown = error.response?.data;
  if (typeof body !== "object" || body === null) return null;

  const { message, error: errorText } = body as {
    message?: unknown;
    error?: unknown;
  };
  const backendText = typeof message === "string" ? message : errorText;

  return typeof backendText === "string" && backendText.trim()
    ? backendText
    : null;
};
