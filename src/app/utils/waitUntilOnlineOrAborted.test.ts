import { onlineManager } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { waitUntilOnlineOrAborted } from "./waitUntilOnlineOrAborted";

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("waitUntilOnlineOrAborted", () => {
  afterEach(() => onlineManager.setOnline(true));

  it("does not wait while the network is up", async () => {
    await expect(waitUntilOnlineOrAborted()).resolves.toBeUndefined();
  });

  it("waits until the network returns", async () => {
    onlineManager.setOnline(false);
    const onWaitFinished = vi.fn();
    void waitUntilOnlineOrAborted().then(onWaitFinished);

    await flushMicrotasks();
    expect(onWaitFinished).not.toHaveBeenCalled();

    onlineManager.setOnline(true);
    await flushMicrotasks();
    expect(onWaitFinished).toHaveBeenCalledOnce();
  });

  it("stops waiting when the request is cancelled", async () => {
    onlineManager.setOnline(false);
    const controller = new AbortController();
    const wait = waitUntilOnlineOrAborted(controller.signal);

    controller.abort();

    await expect(wait).resolves.toBeUndefined();
  });
});
