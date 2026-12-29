export const combineModelSetupStatuses = (
  statuses: (boolean | null)[]
): boolean | null => {
  if (statuses.includes(false)) return false;
  return statuses.includes(true) ? true : null;
};
