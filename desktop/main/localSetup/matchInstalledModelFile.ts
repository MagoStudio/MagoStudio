import { hashFile } from "./hashFile";
import type { ModelGroupItem } from "./listModelGroupItems";

type ModelFileItem = Extract<ModelGroupItem, { kind: "model-file" }>;
type InstalledFile = {
  path: string;
  size: number;
  mtimeMs?: number;
  ctimeMs?: number;
};

const inspectedHashes = new Map<
  string,
  { file: InstalledFile; hash: Promise<string> }
>();

const readInstalledHash = (
  item: ModelFileItem,
  file: InstalledFile,
  signal?: AbortSignal
) => {
  if (!item.alternateVersion || file.mtimeMs === undefined)
    return hashFile(file.path, signal);
  const cached = inspectedHashes.get(item.sha256);
  if (
    cached &&
    cached.file.path === file.path &&
    cached.file.size === file.size &&
    cached.file.mtimeMs === file.mtimeMs &&
    cached.file.ctimeMs === file.ctimeMs
  )
    return cached.hash;
  const hash = hashFile(file.path, signal).catch((error) => {
    if (inspectedHashes.get(item.sha256)?.hash === hash)
      inspectedHashes.delete(item.sha256);
    throw error;
  });
  inspectedHashes.set(item.sha256, { file, hash });
  return hash;
};

export const matchInstalledModelFile = async (
  item: ModelFileItem,
  file: InstalledFile,
  signal?: AbortSignal,
  knownHashes: readonly string[] = []
): Promise<ModelFileItem | undefined> => {
  const alternate = item.alternateVersion;
  const matchesSize = file.size === item.bytes;
  const matchesAlternateSize = file.size === alternate?.bytes;
  if (!matchesSize && !matchesAlternateSize) return undefined;
  const sha256 =
    knownHashes.find(
      (hash) =>
        (matchesSize && hash === item.sha256) ||
        (matchesAlternateSize && hash === alternate?.sha256)
    ) ?? (await readInstalledHash(item, file, signal));
  if (matchesSize && sha256 === item.sha256) return item;
  if (alternate && matchesAlternateSize && sha256 === alternate.sha256)
    return {
      ...item,
      bytes: alternate.bytes,
      sha256,
      downloadUrl: alternate.url,
      alternateVersion: {
        bytes: item.bytes,
        sha256: item.sha256,
        url: item.downloadUrl
      }
    };
  return undefined;
};
