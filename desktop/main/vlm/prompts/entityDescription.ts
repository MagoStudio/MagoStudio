import { ENTITY_PROMPTS } from "./textContracts.generated";

export type EntityDescriptionKind = keyof typeof ENTITY_PROMPTS;

export const entityDescriptionPrompt = (
  value: string
): { kind: EntityDescriptionKind; prompt: string } => {
  const normalized = value.trim().toLowerCase();
  const kind = Object.hasOwn(ENTITY_PROMPTS, normalized)
    ? (normalized as EntityDescriptionKind)
    : "character";
  return { kind, prompt: ENTITY_PROMPTS[kind] };
};
