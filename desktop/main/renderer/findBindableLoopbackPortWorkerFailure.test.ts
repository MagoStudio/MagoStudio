import { EventEmitter } from "node:events";

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ createWorker: vi.fn() }));
vi.mock("node:worker_threads", () => ({
  Worker: class {
    constructor() {
      return mocks.createWorker();
    }
  }
}));

import { findBindableLoopbackPort } from "./findBindableLoopbackPort";

const CANDIDATE_PORT = 47821;

describe("findBindableLoopbackPort when the worker breaks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("logs a worker error instead of leaving it uncaught, and stops the worker", () => {
    const worker = Object.assign(new EventEmitter(), {
      unref: vi.fn(),
      terminate: vi.fn().mockResolvedValue(0)
    });
    mocks.createWorker.mockReturnValue(worker);
    const log = vi.fn();

    expect(findBindableLoopbackPort([CANDIDATE_PORT], log, 0)).toEqual({
      status: "timed-out"
    });
    expect(worker.terminate).toHaveBeenCalledOnce();
    expect(() => worker.emit("error", new Error("no memory"))).not.toThrow();
    expect(log).toHaveBeenCalledWith(expect.stringContaining("no memory"));
  });

  it("reports a failure when the worker cannot be created", () => {
    mocks.createWorker.mockImplementation(() => {
      throw new Error("thread refused");
    });
    const log = vi.fn();

    expect(findBindableLoopbackPort([CANDIDATE_PORT], log)).toEqual({
      status: "failed"
    });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("thread refused"));
  });
});
