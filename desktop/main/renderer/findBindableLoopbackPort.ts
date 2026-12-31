import { Worker } from "node:worker_threads";

const PROBE_TIMEOUT_MS = 10_000;
const NO_BINDABLE_PORT = -1;
const PROBE_FAILED = -2;

const PROBE_SOURCE = `
const { workerData } = require("node:worker_threads");
const result = new Int32Array(workerData.resultBuffer);
const finish = (value) => {
  Atomics.store(result, 0, value);
  Atomics.notify(result, 0);
};
const probe = ([port, ...remainingPorts]) => {
  if (port === undefined) {
    finish(${NO_BINDABLE_PORT});
    return;
  }
  try {
    const server = require("node:net").createServer();
    server.once("error", () => probe(remainingPorts));
    server.listen(port, "127.0.0.1", () => server.close(() => finish(port)));
  } catch {
    finish(${PROBE_FAILED});
  }
};
probe(workerData.candidatePorts);
`;

export type PortProbeOutcome =
  | { status: "found"; port: number }
  | { status: "none-bindable" }
  | { status: "timed-out" }
  | { status: "failed" };

/**
 * Finds the first candidate that can be bound on loopback. Blocks the calling
 * thread, because the port has to be known before Chromium starts and `listen`
 * only reports its outcome asynchronously. Never throws: a broken probe must
 * not stop the app from starting.
 */
export const findBindableLoopbackPort = (
  candidatePorts: readonly number[],
  log: (message: string) => void,
  timeoutMs = PROBE_TIMEOUT_MS
): PortProbeOutcome => {
  const resultBuffer = new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT);
  const result = new Int32Array(resultBuffer);
  const logWorkerError = (error: unknown): void =>
    log(`Renderer port probe worker error: ${String(error)}`);

  let worker: Worker;
  try {
    worker = new Worker(PROBE_SOURCE, {
      eval: true,
      workerData: { resultBuffer, candidatePorts }
    });
  } catch (error) {
    logWorkerError(error);
    return { status: "failed" };
  }
  worker.on("error", logWorkerError);
  worker.unref();

  const waitResult = Atomics.wait(result, 0, 0, timeoutMs);
  void worker.terminate();
  if (waitResult === "timed-out") return { status: "timed-out" };

  const value = Atomics.load(result, 0);
  if (value === NO_BINDABLE_PORT) return { status: "none-bindable" };
  if (value === PROBE_FAILED) return { status: "failed" };
  return { status: "found", port: value };
};
