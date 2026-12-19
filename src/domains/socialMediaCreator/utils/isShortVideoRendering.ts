import { ShortPipeline, ShortScene } from "@schemas/short";

export const isShortVideoRendering = ({
  shortPipeline,
  shortScenes
}: {
  shortPipeline: ShortPipeline | undefined;
  shortScenes: ShortScene[];
}): boolean => {
  if (shortPipeline?.status !== "running") return false;
  if (shortPipeline.stage === "export") return true;
  const isAnySceneRendering = shortScenes.some(
    (scene) => scene.status === "rendering"
  );
  return shortPipeline.stage === "scenes" && isAnySceneRendering;
};
