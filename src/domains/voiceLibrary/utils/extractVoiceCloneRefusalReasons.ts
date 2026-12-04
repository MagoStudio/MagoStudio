import { VoiceCloneReadinessSchema } from "@schemas/voiceLibrary";
import axios from "axios";
import { z } from "zod";

const HTTP_BAD_REQUEST = 400;

const VoiceCloneRefusalSchema = z.object({
  readiness: VoiceCloneReadinessSchema
});

export const extractVoiceCloneRefusalReasons = (error: unknown): string[] => {
  if (!axios.isAxiosError(error)) return [];
  if (error.response?.status !== HTTP_BAD_REQUEST) return [];
  const refusal = VoiceCloneRefusalSchema.safeParse(error.response.data);
  return refusal.success ? refusal.data.readiness.blocked : [];
};
