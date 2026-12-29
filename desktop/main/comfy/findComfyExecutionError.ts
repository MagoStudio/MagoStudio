import { asRecord } from "./asRecord";

export const findComfyExecutionError = (
  value: unknown
): Record<string, unknown> | null => {
  if (Array.isArray(value)) {
    if (value[0] === "execution_error") return asRecord(value[1]);
    for (let index = value.length - 1; index >= 0; index -= 1) {
      const found = findComfyExecutionError(value[index]);
      if (found) return found;
    }
    return null;
  }
  const item = asRecord(value);
  if (!item) return null;
  if (
    [item.exception_message, item.exception_type].some(
      (field) => typeof field === "string" && field.trim()
    )
  )
    return item;
  for (const child of Object.values(item)) {
    const found = findComfyExecutionError(child);
    if (found) return found;
  }
  return null;
};
