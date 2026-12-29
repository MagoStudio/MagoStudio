import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi } from "@/platform/localDesktop";

import { EnhancePromptRequestBody, EnhancedPrompt } from "../interface";
import { TextModelRoute } from "../useTextModelRoute";

/** On the desktop app, `route` "cloud" sends it to Mago cloud's Gemini instead of
 *  the local text model; the request and response are the same either way. */
export const postEnhancePrompt = async (
  requestBody: EnhancePromptRequestBody,
  route: TextModelRoute
) => {
  if (route === "local") {
    return getLocalDesktopApi().vlm.enhancePrompt({
      query: requestBody.query,
      version: requestBody.version
    });
  }

  const response = await backendApiClient.post<EnhancedPrompt>(
    `/chat/enhance-prompt`,
    requestBody,
    { shouldFailWhenOffline: true }
  );

  return response.data;
};
