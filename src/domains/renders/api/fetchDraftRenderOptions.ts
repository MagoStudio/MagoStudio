import { z } from "zod";

import { backendApiClient } from "@/lib/backend-api-client";

const DraftRenderOptionsSchema = z.object({
  draft_engines: z.array(z.string()),
  draft_resolution: z.string(),
  final_resolutions: z.array(z.string())
});

export type DraftRenderOptions = z.infer<typeof DraftRenderOptionsSchema>;

export const fetchDraftRenderOptions =
  async (): Promise<DraftRenderOptions> => {
    const response = await backendApiClient.get(`/assets/add_render`);
    return DraftRenderOptionsSchema.parse(response.data);
  };
