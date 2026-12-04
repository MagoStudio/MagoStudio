import axios from "axios";

const HTTP_SERVICE_UNAVAILABLE = 503;

export const isVoiceLibraryUnavailableError = (error: unknown) =>
  axios.isAxiosError(error) &&
  error.response?.status === HTTP_SERVICE_UNAVAILABLE;
