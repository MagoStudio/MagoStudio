import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

import { atomicWriteFile } from "../storage/atomicFile";

const OWNER_ONLY = 0o600;

export interface TokenEncryption {
  isEncryptionAvailable: () => boolean;
  encryptString: (plainText: string) => Buffer;
  decryptString: (encrypted: Buffer) => string;
}

export class ClerkClientTokenStore {
  private currentToken: string | null = null;
  private tokenOnDisk: string | null = null;
  private storedTokenLoad: Promise<string | null> | null = null;
  private lastSave: Promise<void> = Promise.resolve();

  constructor(
    private readonly options: {
      filePath: () => string;
      encryption: TokenEncryption;
      log: (message: string) => void;
    }
  ) {}

  async read(): Promise<string | null> {
    if (this.currentToken) return this.currentToken;
    this.storedTokenLoad ??= this.loadStoredToken();
    const storedToken = await this.storedTokenLoad;
    return this.currentToken ?? storedToken;
  }

  async write(token: string): Promise<void> {
    await this.read();
    this.currentToken = token;
    this.lastSave = this.lastSave.then(() => this.saveToDisk(token));
    await this.lastSave;
  }

  private async saveToDisk(token: string): Promise<void> {
    if (this.tokenOnDisk === token) return;
    try {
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
      this.tokenOnDisk = token;
    } catch (error) {
      this.options.log(`Cloud sign-in could not be saved: ${String(error)}`);
    }
  }

  private async loadStoredToken(): Promise<string | null> {
    try {
      const encrypted = await readFile(this.options.filePath());
      if (!this.options.encryption.isEncryptionAvailable()) {
        this.options.log(
          "Stored cloud sign-in was not read: system encryption is unavailable"
        );
        return null;
      }
      this.tokenOnDisk = this.options.encryption.decryptString(encrypted);
      return this.tokenOnDisk;
    } catch (error) {
      const fileIsMissing = (error as NodeJS.ErrnoException).code === "ENOENT";
      if (!fileIsMissing) {
        this.options.log(`Cloud sign-in could not be read: ${String(error)}`);
      }
      return null;
    }
  }
}
