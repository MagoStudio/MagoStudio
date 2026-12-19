import {
  SHORT_PROMPT_KEYS,
  ShortPromptDefaults,
  ShortPromptOverrides
} from "@schemas/short";

const normalizePromptForComparison = (promptText: string) =>
  promptText.replaceAll("\r\n", "\n").trim();

export const listChangedShortPrompts = ({
  editedShortPrompts,
  shortPromptDefaults
}: {
  editedShortPrompts: ShortPromptOverrides;
  shortPromptDefaults: ShortPromptDefaults;
}): ShortPromptOverrides =>
  Object.fromEntries(
    SHORT_PROMPT_KEYS.flatMap((promptKey) => {
      const editedText = editedShortPrompts[promptKey];
      const isPromptChangedFromDefault =
        editedText !== undefined &&
        normalizePromptForComparison(editedText) !==
          normalizePromptForComparison(shortPromptDefaults[promptKey]);
      return isPromptChangedFromDefault ? [[promptKey, editedText]] : [];
    })
  );
