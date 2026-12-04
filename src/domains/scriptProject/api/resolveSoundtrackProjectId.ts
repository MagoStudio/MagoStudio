import { backendCloudApi } from "@domains/cloud/backendCloudApi";
import { ensureCloudMirrorOfLocalProject } from "@domains/cloud/ensureCloudMirrorOfLocalProject";

import { isLocalApp, getLocalDesktopApi } from "@/platform/localDesktop";
import { isCloudRenderAvailable } from "@/platform/renderTarget";

export const resolveSoundtrackProjectId = async (
  projectId: string,
  createMirror = false
): Promise<string | null> => {
  if (!isLocalApp) return projectId;
  const desktop = getLocalDesktopApi();
  const project = await desktop.projects.get(projectId);
  if (project?.origin !== "local") return projectId;
  if (!isCloudRenderAvailable()) {
    if (createMirror)
      throw new Error("Sign in to Mago Cloud to generate a soundtrack");
    return null;
  }
  if (createMirror) {
    return ensureCloudMirrorOfLocalProject(backendCloudApi(), projectId);
  }
  return (await desktop.cloud.links.get("project", projectId))?.cloudId ?? null;
};
