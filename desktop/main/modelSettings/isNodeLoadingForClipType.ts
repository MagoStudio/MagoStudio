import type { ModelComponentDefinition } from "../../shared/modelSettings";
import type { ComfyGraphNode } from "../comfy/comfyGraph";

export const isNodeLoadingForClipType = (
  component: Pick<ModelComponentDefinition, "clipType">,
  node: ComfyGraphNode
) =>
  !component.clipType ||
  node.inputs.type === undefined ||
  node.inputs.type === component.clipType;
