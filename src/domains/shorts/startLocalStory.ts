import { getLocalDesktopApi } from "@/platform/localDesktop";

export const startLocalStory = async (
  name: string,
  imageModel: string,
  start: (projectId: string) => Promise<string>
): Promise<string> => {
  const { projects } = getLocalDesktopApi();
  const { id } = await projects.create({
    name,
    description: "",
    settings: {
      type: "script_to_shots",
      sheet_render_model: imageModel,
      local_story_pending: true
    }
  });
  try {
    return await start(id);
  } catch (error) {
    // The first save may have succeeded even if the IPC response was lost.
    const project = await projects.get(id);
    const settings = project?.settings as Record<string, unknown> | undefined;
    if (settings?.local_story) return id;
    if (project?.origin === "local" && settings?.local_story_pending === true)
      await projects.delete(id);
    throw error;
  }
};
