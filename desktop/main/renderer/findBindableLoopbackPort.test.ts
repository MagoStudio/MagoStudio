import { AddressInfo, createServer, Server } from "node:net";

import { afterEach, describe, expect, it, vi } from "vitest";

import { findBindableLoopbackPort } from "./findBindableLoopbackPort";

const log = vi.fn();
const openServers: Server[] = [];

const occupyPort = async (): Promise<number> => {
  const server = createServer();
  openServers.push(server);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return (server.address() as AddressInfo).port;
};

const releasePorts = async (): Promise<void> => {
  await Promise.all(
    openServers
      .splice(0)
      .map(
        (server) =>
          new Promise<void>((resolve) => server.close(() => resolve()))
      )
  );
};

afterEach(releasePorts);

describe("findBindableLoopbackPort", () => {
  it("returns the first candidate when it is free", async () => {
    const firstPort = await occupyPort();
    const secondPort = await occupyPort();
    await releasePorts();

    expect(findBindableLoopbackPort([firstPort, secondPort], log)).toEqual({
      status: "found",
      port: firstPort
    });
  });

  it("skips candidates that cannot be bound", async () => {
    const freePort = await occupyPort();
    await releasePorts();
    const occupiedPort = await occupyPort();

    expect(findBindableLoopbackPort([occupiedPort, freePort], log)).toEqual({
      status: "found",
      port: freePort
    });
  });

  it("reports when no candidate can be bound", async () => {
    expect(findBindableLoopbackPort([await occupyPort()], log)).toEqual({
      status: "none-bindable"
    });
  });

  it("reports a timeout separately from having no bindable port", () => {
    expect(findBindableLoopbackPort([0], log, 0)).toEqual({
      status: "timed-out"
    });
  });

  it("reports a failure when the probe itself throws", () => {
    const portOutOfRange = 70000;
    expect(findBindableLoopbackPort([portOutOfRange], log)).toEqual({
      status: "failed"
    });
  });
});
