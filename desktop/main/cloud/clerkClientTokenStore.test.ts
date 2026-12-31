import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ClerkClientTokenStore } from "./clerkClientTokenStore";

let directory: string;
let filePath: string;

const reverse = (value: string) => value.split("").reverse().join("");

const createStore = (encryptionIsAvailable = true) =>
  new ClerkClientTokenStore({
    filePath: () => filePath,
    log: vi.fn(),
    encryption: {
      isEncryptionAvailable: () => encryptionIsAvailable,
      encryptString: (plainText) => Buffer.from(`sealed:${reverse(plainText)}`),
      decryptString: (encrypted) => {
        const contents = encrypted.toString();
        if (!contents.startsWith("sealed:")) throw new Error("not sealed");
        return reverse(contents.slice("sealed:".length));
      }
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
    const pendingWrite = store.write("first");
    await pendingWrite;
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

  it("drops a stored token it cannot decrypt", async () => {
    filePath = path.join(directory, "token.bin");
    await writeFile(filePath, "damaged");

    expect(await createStore().read()).toBeNull();
    await expect(readFile(filePath)).rejects.toThrow("ENOENT");
  });
});
