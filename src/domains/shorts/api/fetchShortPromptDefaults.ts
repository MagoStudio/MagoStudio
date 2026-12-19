import { ShortPromptDefaults, ShortPromptDefaultsSchema } from "@schemas/short";

import { backendApiClient } from "@/lib/backend-api-client";

export const fetchShortPromptDefaults =
  async (): Promise<ShortPromptDefaults> => {
    const response = await backendApiClient.get("/shorts/prompts");
    return ShortPromptDefaultsSchema.parse(response.data);
  };
