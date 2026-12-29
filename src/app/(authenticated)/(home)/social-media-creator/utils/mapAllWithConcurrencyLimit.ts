export const mapAllWithConcurrencyLimit = async <Item, Result>({
  items,
  concurrencyLimit,
  mapItem
}: {
  items: Item[];
  concurrencyLimit: number;
  mapItem: (item: Item) => Promise<Result>;
}): Promise<Result[]> => {
  const settledResults: PromiseSettledResult<Result>[] = new Array(
    items.length
  );
  let nextItemIndex = 0;

  const mapRemainingItems = async () => {
    while (nextItemIndex < items.length) {
      const itemIndex = nextItemIndex;
      nextItemIndex += 1;
      try {
        settledResults[itemIndex] = {
          status: "fulfilled",
          value: await mapItem(items[itemIndex])
        };
      } catch (err) {
        settledResults[itemIndex] = { status: "rejected", reason: err };
      }
    }
  };

  const workerCount = Math.min(concurrencyLimit, items.length);
  await Promise.all(Array.from({ length: workerCount }, mapRemainingItems));

  const firstRejection = settledResults.find(
    (settledResult) => settledResult.status === "rejected"
  );
  if (firstRejection) throw firstRejection.reason;
  return settledResults.map(
    (settledResult) => (settledResult as PromiseFulfilledResult<Result>).value
  );
};
