import { syncCloudProjectMetadata } from "@domains/scriptProject/syncCloudScriptProjects";

export const refreshProjectAfterCloudRender = async (
  projectId: string
): Promise<void> => {
  try {
    await syncCloudProjectMetadata(projectId);
  } catch (error) {
    // The paid submission already succeeded. A mirror read failure must not trigger submission cleanup or a retry.
    console.warn(
      `Could not refresh project ${projectId} after cloud render submission`,
      error
    );
  }
};
