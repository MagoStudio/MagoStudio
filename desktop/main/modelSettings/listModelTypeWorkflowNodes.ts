import type {
  LocalScriptTextModel,
  OptionalScriptSetupId,
  ScriptSetupRequirement
} from "../../shared/contracts";
import { LOCAL_MODEL_DEFINITIONS } from "../../shared/localModelDefinitions";
import type { LocalModelType } from "../../shared/modelSettings";
import { listComfyRenderModelNodes } from "../imageRenders/comfyModelValidation";
import { optionalScriptSetups } from "../localSetup/optionalScriptSetups";
import { evaluateScriptSetup } from "../localSetup/probeScriptSetup";

const nodesOfSetupGroup = (
  setupGroupId: OptionalScriptSetupId,
  scriptTextModel: LocalScriptTextModel = "qwen38-27b-w4a8"
) =>
  optionalScriptSetups({
    vlmBackend: "qwen3-vl-2b-gguf",
    scriptTextModel
  }).find((setupGroup) => setupGroup.id === setupGroupId)?.nodes ?? [];

const nodeNames = (requirements: ScriptSetupRequirement[]) =>
  requirements.map((requirement) => requirement.name);

const listNodesOfWorkflowsUsingModelType = (
  model: LocalModelType,
  scriptTextModel?: LocalScriptTextModel
): string[] => {
  switch (model) {
    case "text":
      return nodesOfSetupGroup("script-text", scriptTextModel);
    case "minimax":
      return nodeNames(evaluateScriptSetup({}).nodes);
    case "qwen-image":
      return nodesOfSetupGroup("qwen-image-sheet");
    case "qwen-edit":
      return listComfyRenderModelNodes("qwen");
    case "flux":
      return nodesOfSetupGroup("flux-klein-4b-sheet");
  }
};

export const listModelTypeWorkflowNodes = (
  model: LocalModelType,
  scriptTextModel?: LocalScriptTextModel
): string[] => {
  const loadersCheckedPerModelFile = new Set(
    LOCAL_MODEL_DEFINITIONS.find(
      (definition) => definition.id === model
    )?.variants.flatMap((variant) =>
      variant.components.map((component) => component.loader)
    ) ?? []
  );
  return [
    ...new Set(listNodesOfWorkflowsUsingModelType(model, scriptTextModel))
  ].filter((nodeName) => !loadersCheckedPerModelFile.has(nodeName));
};
