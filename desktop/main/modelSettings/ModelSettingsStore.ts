import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import type {
  EndpointModelSettings,
  ModelOperationResult
} from "../../shared/modelSettings";
import { retryWhileFileIsLocked } from "../storage/retryWhileFileIsLocked";

export interface CachedModelHost {
  lastSeenAt: string;
  version: string | null;
  pythonVersion: string | null;
  root: string | null;
  categories: Record<string, string[]>;
  files: Record<string, string[]>;
  devices: unknown[];
}
interface StoredModelEndpoint {
  settings?: EndpointModelSettings;
  host?: CachedModelHost;
  hashes?: Record<string, { size: number; modified: number; sha256: string }>;
  problems?: Record<string, ModelOperationResult>;
  formatChecks?: Record<string, ModelOperationResult>;
  runtime?: Record<string, unknown>;
}
interface ModelSettingsDocument {
  endpoints: Record<string, StoredModelEndpoint>;
}

const fileOperations = new Map<string, Promise<void>>();
const replaceSettingsFile = (temporary: string, destination: string) =>
  retryWhileFileIsLocked(() => rename(temporary, destination));

export class ModelSettingsStore {
  constructor(private readonly filename: string) {}

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const absolute = path.resolve(this.filename);
    const key =
      process.platform === "win32" ? absolute.toLowerCase() : absolute;
    const result = (fileOperations.get(key) ?? Promise.resolve()).then(
      operation
    );
    const settled = result.then(
      () => {},
      () => {}
    );
    fileOperations.set(key, settled);
    void settled.then(() => {
      if (fileOperations.get(key) === settled) fileOperations.delete(key);
    });
    return result;
  }

  async endpoint(endpoint: string): Promise<StoredModelEndpoint> {
    return this.enqueue(
      async () => (await this.read()).endpoints[endpoint] ?? {}
    );
  }

  update(
    endpoint: string,
    update: (current: StoredModelEndpoint) => StoredModelEndpoint
  ): Promise<void> {
    return this.enqueue(async () => {
      const stored = await this.read();
      stored.endpoints[endpoint] = update(stored.endpoints[endpoint] ?? {});
      await mkdir(path.dirname(this.filename), { recursive: true });
      const temporary = `${this.filename}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporary, JSON.stringify(stored, null, 2), {
          mode: 0o600
        });
        await replaceSettingsFile(temporary, this.filename);
      } finally {
        await unlink(temporary).catch(() => undefined);
      }
    });
  }

  recordProblem(
    endpoint: string,
    key: string,
    result: ModelOperationResult
  ): Promise<void> {
    return this.update(endpoint, (current) => {
      const lastRecorded = Math.max(
        0,
        ...Object.values(current.problems ?? {}).map(
          (problem) => Date.parse(String(problem.details?.recordedAt)) || 0
        )
      );
      const recorded: ModelOperationResult = {
        ...result,
        details: {
          ...result.details,
          recordedAt: new Date(
            Math.max(Date.now(), lastRecorded + 1)
          ).toISOString()
        }
      };
      // Older settings keep the last format check only in the shared result slot.
      const formatCheck =
        result.details?.action === "compatibility"
          ? recorded
          : current.problems?.[key];
      return {
        ...current,
        problems: { ...current.problems, [key]: recorded },
        ...(formatCheck?.details?.action === "compatibility" && {
          formatChecks: { ...current.formatChecks, [key]: formatCheck }
        })
      };
    });
  }

  private async read(): Promise<ModelSettingsDocument> {
    try {
      const value: unknown = JSON.parse(await readFile(this.filename, "utf8"));
      if (
        !value ||
        typeof value !== "object" ||
        !("endpoints" in value) ||
        !value.endpoints ||
        typeof value.endpoints !== "object" ||
        Array.isArray(value.endpoints)
      )
        throw new Error("Invalid model settings document");
      return value as ModelSettingsDocument;
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "ENOENT"
      )
        return { endpoints: {} };
      throw error;
    }
  }
}
