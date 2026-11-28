import { describe, expect, it, vi } from "vitest";

import { ComfyProbeCache } from "./ComfyProbeCache";

describe("ComfyProbeCache", () => {
  it("probes once and serves later reads from the cache", async () => {
    const cache = new ComfyProbeCache<string>();
    const probe = vi.fn(async () => "installed");
    expect(await cache.read("setup", probe)).toBe("installed");
    expect(await cache.read("setup", probe)).toBe("installed");
    expect(probe).toHaveBeenCalledTimes(1);
  });

  it("shares one probe between reads that arrive while it runs", async () => {
    const cache = new ComfyProbeCache<string>();
    const probe = vi.fn(async () => "installed");
    await Promise.all([cache.read("setup", probe), cache.read("setup", probe)]);
    expect(probe).toHaveBeenCalledTimes(1);
  });

  it("probes again after an invalidation", async () => {
    const cache = new ComfyProbeCache<string>();
    const probe = vi
      .fn()
      .mockResolvedValueOnce("missing")
      .mockResolvedValueOnce("installed");
    await cache.read("setup", probe);
    cache.invalidate();
    expect(await cache.read("setup", probe)).toBe("installed");
  });

  it("probes on a fresh read even when a result is cached", async () => {
    const cache = new ComfyProbeCache<string>();
    const probe = vi
      .fn()
      .mockResolvedValueOnce("ready")
      .mockResolvedValueOnce("missing");
    await cache.read("setup", probe);
    expect(await cache.readFresh("setup", probe)).toBe("missing");
    expect(await cache.read("setup", probe)).toBe("missing");
  });

  it("does not cache a result that finished after an invalidation", async () => {
    const cache = new ComfyProbeCache<string>();
    let resolveStaleProbe: (result: string) => void = () => undefined;
    const staleProbe = new Promise<string>((resolve) => {
      resolveStaleProbe = resolve;
    });
    const pendingRead = cache.read("setup", () => staleProbe);
    cache.invalidate();
    resolveStaleProbe("missing");
    await pendingRead;
    expect(await cache.read("setup", async () => "installed")).toBe(
      "installed"
    );
  });

  it("does not cache a result the probe could not verify", async () => {
    const cache = new ComfyProbeCache<{ verified: boolean }>(
      (result) => result.verified
    );
    const probe = vi
      .fn()
      .mockResolvedValueOnce({ verified: false })
      .mockResolvedValueOnce({ verified: true });
    await cache.read("model", probe);
    expect(await cache.read("model", probe)).toEqual({ verified: true });
  });

  it("does not cache a failed probe", async () => {
    const cache = new ComfyProbeCache<string>();
    await expect(
      cache.read("setup", async () => {
        throw new Error("Offline");
      })
    ).rejects.toThrow("Offline");
    expect(await cache.read("setup", async () => "installed")).toBe(
      "installed"
    );
  });
});
