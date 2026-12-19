import { ShortImageJob } from "@schemas/short";

import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi } from "@/platform/localDesktop";

import { isLocalStory } from "../localStories";

export const putShortImageJob = async ({
  projectId,
  assetId,
  job,
  subject
}: {
  projectId: string;
  assetId: string;
  job: ShortImageJob;
  subject: string;
}): Promise<void> => {
  if (await isLocalStory(projectId)) {
    await getLocalDesktopApi().scriptProjects.story({
      action: "image",
      projectId,
      assetId,
      job,
      subject
    });
    return;
  }
  await backendApiClient.put(`/shorts/${projectId}/images/${assetId}`, {
    job,
    subject
  });
};
