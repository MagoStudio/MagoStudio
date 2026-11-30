import { asRecord } from "./asRecord";

export const comboChoices = (node: unknown, inputName: string): string[] => {
  const input = asRecord(asRecord(node)?.input);
  for (const group of ["required", "optional"]) {
    const definition = asRecord(input?.[group])?.[inputName];
    if (!Array.isArray(definition)) continue;
    const options = Array.isArray(definition[0])
      ? definition[0]
      : asRecord(definition[1])?.options;
    if (Array.isArray(options))
      return options.filter(
        (option): option is string => typeof option === "string"
      );
  }
  return [];
};
