import axios, { HttpStatusCode } from "axios";

export type FinalizeDraftErrorKind =
  | "draft_expired"
  | "draft_incompatible_with_safety_setting"
  | "finalize_unavailable"
  | "retryable";

const readBackendErrorMessage = (responseBody: unknown): string => {
  if (typeof responseBody !== "object" || responseBody === null) return "";
  const { error } = responseBody as Record<string, unknown>;
  return typeof error === "string" ? error : "";
};

export const classifyFinalizeDraftError = (
  error: unknown
): FinalizeDraftErrorKind => {
  if (!axios.isAxiosError(error)) return "retryable";
  const status = error.response?.status;
  if (status === HttpStatusCode.Gone) return "draft_expired";
  if (status !== HttpStatusCode.Conflict) return "retryable";
  const backendErrorMessage = readBackendErrorMessage(error.response?.data);
  return backendErrorMessage.toLowerCase().includes("safety")
    ? "draft_incompatible_with_safety_setting"
    : "finalize_unavailable";
};
