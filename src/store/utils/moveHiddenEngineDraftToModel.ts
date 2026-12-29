import { RenderSource } from "@domains/renders/types";
import { RENDER_MODELS } from "@models/video/constants";
import { extractDefaultVideoSettings } from "@models/video/extractDefaultVideoSettings";
import { VideoModelDefinition, VideoSettings } from "@models/video/types";
import { doesModelDeclareSettingKey } from "@models/video/utils/doesModelDeclareSettingKey";
import { modelSupportedSourceRoles } from "@models/video/utils/modelSupportedSourceRoles";

import { hasPreservableValue } from "./hasPreservableValue";
import { migrateLegacySources } from "./migrateLegacySources";

type Draft = {
  selectedModelName: string;
  values?: VideoSettings;
  sources?: RenderSource[];
};

const SINGLE_IMAGE_SLOT_ROLES = new Set<RenderSource["type"]>([
  "key_frame",
  "style_reference"
]);

export const moveHiddenEngineDraftToModel = (
  { selectedModelName, values: draftValues = {}, sources: draftSources }: Draft,
  targetModel: VideoModelDefinition
): { values: VideoSettings; sources: RenderSource[] } => {
  const hiddenModel = RENDER_MODELS.find(
    (model) => model.name === selectedModelName
  );
  const isPromptWrittenByUser =
    hasPreservableValue(draftValues.prompt) &&
    draftValues.prompt !== extractDefaultVideoSettings(hiddenModel).prompt;
  const isPromptKept =
    isPromptWrittenByUser && doesModelDeclareSettingKey(targetModel, "prompt");

  const values = {
    ...extractDefaultVideoSettings(targetModel),
    ...(isPromptKept && { prompt: draftValues.prompt })
  };
  const supportedSourceRoles = modelSupportedSourceRoles(targetModel, values);
  const sources = migrateLegacySources(draftValues, draftSources)
    .map((entry): RenderSource =>
      SINGLE_IMAGE_SLOT_ROLES.has(entry.type) &&
      !supportedSourceRoles.has(entry.type)
        ? { asset_id: entry.asset_id, type: "reference_frame" }
        : entry
    )
    .filter((entry) => supportedSourceRoles.has(entry.type));

  return { values, sources };
};
