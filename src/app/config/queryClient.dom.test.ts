import { onlineManager, QueryObserver } from "@tanstack/react-query";
import { isFailedQuery } from "@utils/isFailedQuery";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getQueryClient } from "./queryClient";

describe("getQueryClient while the network is down", () => {
  const queryClient = getQueryClient();

  beforeEach(() => {
    queryClient.mount();
    onlineManager.setOnline(false);
  });

  afterEach(() => {
    onlineManager.setOnline(true);
    queryClient.unmount();
    queryClient.clear();
  });

  it("still reads local data", async () => {
    const observer = new QueryObserver(queryClient, {
      queryKey: ["local-read"],
      queryFn: async () => "mago-media://asset/local"
    });
    const unsubscribe = observer.subscribe(() => {});

    await vi.waitFor(() =>
      expect(observer.getCurrentResult().data).toBe("mago-media://asset/local")
    );
    unsubscribe();
  });

  it("still saves local changes", async () => {
    const saveLocally = vi.fn().mockResolvedValue("saved");
    const mutation = queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: saveLocally });

    await expect(mutation.execute(undefined)).resolves.toBe("saved");
  });

  it("retries a failed read when the network returns", async () => {
    const readCloudVideo = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue("https://cdn.example/video.mp4");
    const observer = new QueryObserver(queryClient, {
      queryKey: ["cloud-read"],
      queryFn: readCloudVideo,
      retry: false,
      staleTime: Infinity,
      refetchOnReconnect: isFailedQuery
    });
    const unsubscribe = observer.subscribe(() => {});
    await vi.waitFor(() =>
      expect(observer.getCurrentResult().isError).toBe(true)
    );

    onlineManager.setOnline(true);

    await vi.waitFor(() =>
      expect(observer.getCurrentResult().data).toBe(
        "https://cdn.example/video.mp4"
      )
    );
    unsubscribe();
  });
});
