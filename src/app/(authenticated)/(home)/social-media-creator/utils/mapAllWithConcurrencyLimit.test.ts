import { describe, expect, it } from "vitest";

import { mapAllWithConcurrencyLimit } from "./mapAllWithConcurrencyLimit";

const waitForNextTick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("mapAllWithConcurrencyLimit", () => {
  it("returns the results in the order of the items", async () => {
    const results = await mapAllWithConcurrencyLimit({
      items: [3, 1, 2],
      concurrencyLimit: 2,
      mapItem: async (item) => {
        await new Promise((resolve) => setTimeout(resolve, item));
        return item * 10;
      }
    });

    expect(results).toEqual([30, 10, 20]);
  });

  it("never runs more items at once than the limit", async () => {
    let runningItemCount = 0;
    let mostItemsRunningAtOnce = 0;

    await mapAllWithConcurrencyLimit({
      items: Array.from({ length: 10 }, (_, index) => index),
      concurrencyLimit: 3,
      mapItem: async (item) => {
        runningItemCount += 1;
        mostItemsRunningAtOnce = Math.max(
          mostItemsRunningAtOnce,
          runningItemCount
        );
        await waitForNextTick();
        runningItemCount -= 1;
        return item;
      }
    });

    expect(mostItemsRunningAtOnce).toBe(3);
  });

  it("finishes every item before it throws the first failure", async () => {
    const finishedItems: number[] = [];

    const mapping = mapAllWithConcurrencyLimit({
      items: [0, 1, 2, 3],
      concurrencyLimit: 2,
      mapItem: async (item) => {
        await waitForNextTick();
        if (item === 0) throw new Error("item 0 failed");
        finishedItems.push(item);
        return item;
      }
    });

    await expect(mapping).rejects.toThrow("item 0 failed");
    expect(finishedItems).toEqual([1, 2, 3]);
  });

  it("returns nothing for no items", async () => {
    const results = await mapAllWithConcurrencyLimit({
      items: [],
      concurrencyLimit: 4,
      mapItem: async (item: number) => item
    });

    expect(results).toEqual([]);
  });
});
