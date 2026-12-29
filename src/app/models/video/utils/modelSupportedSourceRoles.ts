import { RenderSourceType } from "@domains/renders/types";
import { parseSourceImageTypes } from "@domains/renders/utils/parseSourceImageTypes";
import { VideoModelDefinition, VideoSettings } from "@models/video/types";
import { flattenSettingsGroups } from "@models/video/utils/flattenSettingsGroups";

export const modelSupportedSourceRoles = (
  model: VideoModelDefinition,
  values?: VideoSettings
): Set<RenderSourceType> => {
  const roles = new Set<RenderSourceType>();

  for (const section of flattenSettingsGroups(model)) {
    for (const setting of section.settings) {
      if (values && setting.hidingCondition?.(values)) continue;
      for (const role of parseSourceImageTypes(
        setting.specificConfig?.sourceRoles
      )) {
        roles.add(role);
      }
    }
  }

  for (const role of model.capabilities.wireSourceRoles ?? []) {
    roles.add(role);
  }

  if (model.capabilities.supportsReferenceAudioSources) {
    roles.add("reference_audio");
  }

  return roles;
};
