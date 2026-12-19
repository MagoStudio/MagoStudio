export const designMasterToken = (
  key: Record<string, unknown>
): string | null => {
  if (typeof key.master_token === "string" && key.master_token)
    return key.master_token;
  const token = key.token ?? key.token_name;
  if (typeof token !== "string") return null;
  const separator = token.indexOf("--");
  return separator > 0 ? token.slice(0, separator) : null;
};
