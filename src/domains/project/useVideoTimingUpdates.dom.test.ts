import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { queryKeys } from "@/queryKeys";

import { useVideoTimingUpdates } from "./useVideoTimingUpdates";

afterEach(() => {
  Reflect.deleteProperty(window, "mago");
});

it("refreshes the measured video and its Project even with an infinite stale time", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, refetchOnMount: false } }
  });
  const unsubscribe = vi.fn();
  const subscribe = vi.fn(
    (_listener: (projectId: string, assetId: string) => void) => unsubscribe
  );
  Object.defineProperty(window, "mago", {
    configurable: true,
    value: { imageRenders: { onVideoTimingMeasured: subscribe } }
  });
  const keys = [queryKeys.project.byId("p"), queryKeys.videoAsset.byId("v")];
  const unrelated = queryKeys.project.byId("other");
  let frames = 120;
  for (const queryKey of [...keys, unrelated]) {
    await client.fetchQuery({ queryKey, queryFn: async () => frames });
  }
  const readQueue = vi.fn(async () => frames);
  const queue = new QueryObserver(client, {
    queryKey: queryKeys.queue.all,
    queryFn: readQueue
  });
  const unwatch = queue.subscribe(() => {});
  await waitFor(() => expect(queue.getCurrentResult().data).toBe(120));
  const { unmount } = renderHook(() => useVideoTimingUpdates(client));
  frames = 124;
  subscribe.mock.calls[0][0]("p", "v");
  subscribe.mock.calls[0][0]("p", "v2");
  await waitFor(() =>
    expect(keys.map((key) => client.getQueryData(key))).toEqual([124, 124])
  );
  await waitFor(() => expect(queue.getCurrentResult().data).toBe(124));
  expect(readQueue).toHaveBeenCalledTimes(2);
  unwatch();
  expect(client.getQueryData(unrelated)).toBe(120);
  unmount();
  expect(unsubscribe).toHaveBeenCalledOnce();
  client.clear();
});
