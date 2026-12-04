import axios from "axios";

import { readSoundtrackRequestErrorMessage } from "./readSoundtrackRequestErrorMessage";

const INSUFFICIENT_BALANCE_MESSAGE = "Insufficient balance";
const HTTP_BAD_REQUEST = 400;

export type SoundtrackComposeRefusal =
  | "insufficientCredits"
  | "promptRejected"
  | "composeFailed";

export const classifySoundtrackComposeRefusal = (
  error: unknown
): SoundtrackComposeRefusal => {
  if (readSoundtrackRequestErrorMessage(error) === INSUFFICIENT_BALANCE_MESSAGE)
    return "insufficientCredits";
  const isBadRequest =
    axios.isAxiosError(error) && error.response?.status === HTTP_BAD_REQUEST;
  return isBadRequest ? "promptRejected" : "composeFailed";
};
