export const MOST_RECENT_SHORTS_KEPT_IN_BROWSER = 50;

export const saveEntryForMostRecentShorts = <ShortEntry>({
  entriesByShortId,
  shortId,
  entry
}: {
  entriesByShortId: Record<string, ShortEntry>;
  shortId: string;
  entry: ShortEntry;
}): Record<string, ShortEntry> => {
  const { [shortId]: _replacedEntry, ...entriesOfOtherShorts } =
    entriesByShortId;
  const mostRecentOtherShortEntries = Object.entries(
    entriesOfOtherShorts
  ).slice(-(MOST_RECENT_SHORTS_KEPT_IN_BROWSER - 1));
  return {
    ...Object.fromEntries(mostRecentOtherShortEntries),
    [shortId]: entry
  };
};
