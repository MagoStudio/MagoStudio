export const listMissingPromptPlaceholders = <Placeholder extends string>({
  promptText,
  requiredPlaceholders
}: {
  promptText: string;
  requiredPlaceholders: readonly Placeholder[];
}): Placeholder[] =>
  requiredPlaceholders.filter(
    (placeholder) => !promptText.includes(placeholder)
  );
