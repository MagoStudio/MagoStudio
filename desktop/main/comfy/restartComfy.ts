import type { ComfyLauncher } from "./ComfyLauncher";
import { rebootThroughComfyManager } from "./comfyManagerReboot";

export const restartComfy = async ({
  launcher,
  endpoint,
  useLocalLauncher = true
}: {
  launcher: Pick<
    ComfyLauncher,
    | "isLaunchedProcessRunning"
    | "restartLaunchedProcess"
    | "relaunchProcessStartedOutsideMago"
    | "waitUntilEndpointStopsAnswering"
  >;
  endpoint: string;
  useLocalLauncher?: boolean;
}): Promise<void> => {
  if (!useLocalLauncher) {
    if (!(await rebootThroughComfyManager(endpoint)))
      throw new Error(
        `Restart ComfyUI at ${endpoint} to load the installed nodes.`
      );
    await launcher.waitUntilEndpointStopsAnswering(endpoint);
    return;
  }
  if (launcher.isLaunchedProcessRunning())
    return launcher.restartLaunchedProcess();
  if (await rebootThroughComfyManager(endpoint)) {
    const hasComfyManagerStoppedComfy = await launcher
      .waitUntilEndpointStopsAnswering()
      .then(() => true)
      .catch(() => false);
    if (hasComfyManagerStoppedComfy) return;
  }
  await launcher.relaunchProcessStartedOutsideMago();
};
