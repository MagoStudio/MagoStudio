import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ClerkClientTokenStore,
  type TokenEncryption
} from "./clerkClientTokenStore";

let directory: string;
let filePath: string;

const reverse = (value: string) => value.split("").reverse().join("");

const seal = (plainText: string) => Buffer.from(`sealed:${reverse(plainText)}`);

const createStore = (
  encryptionIsAvailable = true,
  encryptionOverrides: Partial<TokenEncryption> = {}
) =>
  new ClerkClientTokenStore({
    filePath: () => filePath,
    log: vi.fn(),
    encryption: {
      isEncryptionAvailable: () => encryptionIsAvailable,
      encryptString: seal,
      decryptString: (encrypted) =>
        reverse(encrypted.toString().slice("sealed:".length)),
      ...encryptionOverrides
    }
  });

beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "mago-clerk-token-"));
  filePath = path.join(directory, "sign-in", "token.bin");
});

afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("ClerkClientTokenStore", () => {
  it("has no token before the first sign-in", async () => {
    expect(await createStore().read()).toBeNull();
  });

  it("keeps the token across launches without storing it in plain text", async () => {
    await createStore().write("client-token");

    expect(await createStore().read()).toBe("client-token");
    expect(await readFile(filePath, "utf8")).not.toContain("client-token");
  });

  it("returns a new token as soon as it is written", async () => {
    const store = createStore();
    await store.write("first");
    await store.write("second");
    expect(await store.read()).toBe("second");
    expect(await createStore().read()).toBe("second");
  });

  it("never writes to disk when encryption is unavailable", async () => {
    const store = createStore(false);
    await store.write("client-token");

    expect(await store.read()).toBe("client-token");
    await expect(readFile(filePath)).rejects.toThrow("ENOENT");
  });

  it("keeps a stored token it cannot decrypt, so a later launch can retry", async () => {
    await createStore().write("client-token");
    const lockedStore = createStore(true, {
      decryptString: () => {
        throw new Error("keychain is locked");
      }
    });

    expect(await lockedStore.read()).toBeNull();
    expect(await createStore().read()).toBe("client-token");
  });

  it("keeps the stored token when encryption is unavailable for one launch", async () => {
    await createStore().write("client-token");
    const lockedStore = createStore(false);

    expect(await lockedStore.read()).toBeNull();
    await lockedStore.write("this-run-only");
    expect(await createStore().read()).toBe("client-token");
  });

  it("survives a failed save and retries it with the next write", async () => {
    let encryptionFails = true;
    const store = createStore(true, {
      encryptString: (plainText) => {
        if (encryptionFails) throw new Error("disk is full");
        return seal(plainText);
      }
    });

    await expect(store.write("client-token")).resolves.toBeUndefined();
    expect(await store.read()).toBe("client-token");
    encryptionFails = false;
    await store.write("client-token");

    expect(await createStore().read()).toBe("client-token");
  });

  it("leaves the newest token on disk when writes overlap", async () => {
    const store = createStore();
    const tokens = Array.from({ length: 20 }, (_, index) => `token-${index}`);
    await Promise.all(tokens.map((token) => store.write(token)));

    expect(await store.read()).toBe("token-19");
    expect(await createStore().read()).toBe("token-19");
  });
});
