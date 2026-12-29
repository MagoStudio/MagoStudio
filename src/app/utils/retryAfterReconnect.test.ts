import { onlineManager } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { retryAfterReconnect } from "./retryAfterReconnect";

describe("retryAfterReconnect", () => {
  afterEach(() => onlineManager.setOnline(true));

  it("starts over when the network drops midway", async () => {
    const readThenWrite = vi
      .fn<() => Promise<string>>()
      .mockImplementationOnce(async () => {
        onlineManager.setOnline(false);
        throw new Error("Network Error");
      })
      .mockResolvedValue("saved");
    const save = retryAfterReconnect(readThenWrite);

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(readThenWrite).toHaveBeenCalledOnce();

    onlineManager.setOnline(true);
    await expect(save).resolves.toBe("saved");
    expect(readThenWrite).toHaveBeenCalledTimes(2);
  });

  it("passes on an error that happens while online", async () => {
    const readThenWrite = vi.fn().mockRejectedValue(new Error("Forbidden"));

    await expect(retryAfterReconnect(readThenWrite)).rejects.toThrow(
      "Forbidden"
    );
    expect(readThenWrite).toHaveBeenCalledOnce();
  });
});
