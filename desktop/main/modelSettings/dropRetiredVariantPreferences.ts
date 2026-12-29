import { LOCAL_MODEL_DEFINITIONS } from "../../shared/localModelDefinitions";
import type {
  EndpointModelSettings,
  LocalModelDefinition,
  ModelPreferences
} from "../../shared/modelSettings";
import { resolveGgufLoadSettings } from "../../shared/resolveGgufLoadSettings";

const keepOfferedVariant = (
  definition: LocalModelDefinition,
  preferences: ModelPreferences
): ModelPreferences => {
  const offeredVariantIds = definition.variants.map((variant) => variant.id);
  const isVariantOffered = [
    definition.defaultVariant,
    ...offeredVariantIds
  ].includes(preferences.variant);
  return {
    ...preferences,
    ...(preferences.text && definition.id === "text"
      ? { text: resolveGgufLoadSettings(preferences) }
      : {}),
    variant: isVariantOffered ? preferences.variant : definition.defaultVariant,
    bindings: Object.fromEntries(
      Object.entries(preferences.bindings).filter(([bindingKey]) =>
        offeredVariantIds.includes(bindingKey.split(":")[0])
      )
    )
  };
};

export const dropRetiredVariantPreferences = (
  settings: EndpointModelSettings
): EndpointModelSettings => ({
  ...settings,
  models: Object.fromEntries(
    LOCAL_MODEL_DEFINITIONS.flatMap((definition) => {
      const preferences = settings.models[definition.id];
      return preferences
        ? [[definition.id, keepOfferedVariant(definition, preferences)]]
        : [];
    })
  )
});
