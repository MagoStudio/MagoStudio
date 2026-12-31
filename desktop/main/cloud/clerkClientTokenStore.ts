import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";

import { atomicWriteFile } from "../storage/atomicFile";

const OWNER_ONLY = 0o600;

export interface TokenEncryption {
  isEncryptionAvailable: () => boolean;
  encryptString: (plainText: string) => Buffer;
  decryptString: (encrypted: Buffer) => string;
}

export class ClerkClientTokenStore {
  private tokenPromise: Promise<string | null> | null = null;

  constructor(
    private readonly options: {
      filePath: () => string;
      encryption: TokenEncryption;
      log: (message: string) => void;
    }
  ) {}

  read(): Promise<string | null> {
    this.tokenPromise ??= this.readStoredToken();
    return this.tokenPromise;
  }

  async write(token: string): Promise<void> {
    if ((await this.read()) === token) return;
    this.tokenPromise = Promise.resolve(token);

    if (!this.options.encryption.isEncryptionAvailable()) {
      this.options.log(
        "Cloud sign-in is kept for this run only: system encryption is unavailable"
      );
      return;
    }
    const filePath = this.options.filePath();
    await mkdir(path.dirname(filePath), { recursive: true });
    await atomicWriteFile(
      filePath,
      this.options.encryption.encryptString(token),
      { mode: OWNER_ONLY }
    );
  }

  private async readStoredToken(): Promise<string | null> {
    const filePath = this.options.filePath();
    let encrypted: Buffer;
    try {
      encrypted = await readFile(filePath);
    } catch (error) {
      const fileIsMissing = (error as NodeJS.ErrnoException).code === "ENOENT";
      if (!fileIsMissing) {
        this.options.log(`Cloud sign-in could not be read: ${String(error)}`);
      }
      return null;
    }
    if (!this.options.encryption.isEncryptionAvailable()) return null;
    try {
      return this.options.encryption.decryptString(encrypted);
    } catch {
      this.options.log("Stored cloud sign-in could not be decrypted; removed");
      await rm(filePath, { force: true });
      return null;
    }
  }
}
