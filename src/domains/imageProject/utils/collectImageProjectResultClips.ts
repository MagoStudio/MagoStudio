import { Clip } from "@schemas/clip";
import { LayerType } from "@schemas/layer";
import { Project } from "@schemas/project";

export const collectImageProjectResultClips = (project: Project): Clip[] =>
  (project.timelines ?? [])
    .flatMap((timeline) => timeline.layers)
    .filter((layer) => layer.type === LayerType.IMG2IMG)
    .flatMap((layer) => layer.clips)
    .toSorted(
      (earlierClip, laterClip) =>
        laterClip.asset.created_at.getTime() -
        earlierClip.asset.created_at.getTime()
    );
