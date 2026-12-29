import { onlineManager } from "@tanstack/react-query";
import { InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("backendApiClient credential barrier", () => {
  it("lets the UI initialize while holding cloud requests until the API key arrives", async () => {
    vi.resetModules();
    const { backendApiClient, initializeBackendApiClient, setApiKey } =
      await import("./backend-api-client");
    const getToken = vi.fn().mockResolvedValue("clerk-token");
    initializeBackendApiClient(getToken, { waitForApiKey: true });

    let adapterCalled = false;
    const request = backendApiClient.get("/projects", {
      adapter: async (config) => {
        adapterCalled = true;
        return {
          data: {},
          status: 200,
          statusText: "OK",
          headers: {},
          config
        };
      }
    });
    await Promise.resolve();
    expect(adapterCalled).toBe(false);

    setApiKey("local-api-key");
    const response = await request;

    expect(adapterCalled).toBe(true);
    expect(response.config.headers.Authorization).toBe("Bearer clerk-token");
    expect(response.config.headers["X-API-Key"]).toBe("local-api-key");
  });
});

describe("backendApiClient while the network is down", () => {
  const respond = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    data: {},
    status: 200,
    statusText: "OK",
    headers: {},
    config
  }));
  const getToken = vi.fn().mockResolvedValue("clerk-token");
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  const loadClient = async () => {
    const { backendApiClient, initializeBackendApiClient } =
      await import("./backend-api-client");
    initializeBackendApiClient(getToken);
    return backendApiClient;
  };

  beforeEach(() => {
    vi.resetModules();
    vi.doMock("@tanstack/react-query", () => ({ onlineManager }));
    respond.mockClear();
    getToken.mockClear();
    onlineManager.setOnline(false);
  });

  afterEach(() => {
    onlineManager.setOnline(true);
    vi.doUnmock("@tanstack/react-query");
  });

  it("holds a cloud write until the network returns, then asks for a fresh token", async () => {
    const backendApiClient = await loadClient();
    const write = backendApiClient.put("/layers/1", {}, { adapter: respond });

    await flush();
    expect(respond).not.toHaveBeenCalled();
    expect(getToken).not.toHaveBeenCalled();

    onlineManager.setOnline(true);
    await write;
    expect(respond).toHaveBeenCalledOnce();
    expect(getToken).toHaveBeenCalledOnce();
  });

  it("does not hold a cloud read", async () => {
    const backendApiClient = await loadClient();

    await backendApiClient.get("/projects", { adapter: respond });

    expect(respond).toHaveBeenCalledOnce();
  });

  it("does not hold a request that should fail when offline", async () => {
    const backendApiClient = await loadClient();

    await backendApiClient.post(
      "/projects/1/shots/generate",
      { dry_run: true },
      { adapter: respond, shouldFailWhenOffline: true }
    );

    expect(respond).toHaveBeenCalledOnce();
  });

  it("drops a held cloud write when it is cancelled", async () => {
    const backendApiClient = await loadClient();
    const controller = new AbortController();
    const write = backendApiClient.post(
      "/layers",
      {},
      { adapter: respond, signal: controller.signal }
    );

    controller.abort();

    await expect(write).rejects.toMatchObject({ code: "ERR_CANCELED" });
    expect(respond).not.toHaveBeenCalled();
  });
});
