import { readdir, stat } from "node:fs/promises";
import path from "node:path";

import { modelBasename } from "../../shared/findFilenameIgnoringCase";
import {
  LOCAL_MODEL_GROUP_IDS,
  type LocalModelGroupId,
  type LocalModelGroupInstallState,
  type SelectedModelGroupVariants
} from "../../shared/localModelGroups";
import type { LibrarySettings } from "../librarySettings";

import {
  listModelGroupItems,
  type ModelGroupItem
} from "./listModelGroupItems";
import { matchInstalledModelFile } from "./matchInstalledModelFile";
import { readRunningComfyAvailability } from "./readRunningComfyAvailability";
import { resolveModelGroupInstallState } from "./resolveModelGroupInstallState";
import { resolveStarterEnginePaths } from "./resolveStarterEnginePaths";

export type InspectedModelGroup = {
  groupId: LocalModelGroupId;
  state: LocalModelGroupInstallState;
  items: ModelGroupItem[];
  missingItems: ModelGroupItem[];
  usesRunningComfy: boolean;
};

const findModelGroupItemOnDisk = async (
  item: ModelGroupItem,
  directoryListings = new Map<string, Promise<string[]>>()
) => {
  const info = await stat(item.absolutePath).catch(() => null);
  if (item.kind === "node-pack")
    return info?.isDirectory()
      ? { path: item.absolutePath, size: info.size }
      : null;
  const matchesSize = (size: number) =>
    size === item.bytes || size === item.alternateVersion?.bytes;
  if (info?.isFile() && matchesSize(info.size))
    return {
      path: item.absolutePath,
      size: info.size,
      mtimeMs: info.mtimeMs,
      ctimeMs: info.ctimeMs
    };
  const directory = path.dirname(item.absolutePath);
  let listing = directoryListings.get(directory);
  if (!listing) {
    listing = readdir(directory, { recursive: true }).catch(() => []);
    directoryListings.set(directory, listing);
  }
  for (const entry of await listing) {
    if (modelBasename(entry).toLowerCase() !== item.name.toLowerCase())
      continue;
    const nestedPath = path.join(directory, entry);
    const nested = await stat(nestedPath).catch(() => null);
    if (nested?.isFile() && matchesSize(nested.size))
      return {
        path: nestedPath,
        size: nested.size,
        mtimeMs: nested.mtimeMs,
        ctimeMs: nested.ctimeMs
      };
  }
  return null;
};

export const installedModelGroupHashes = async (
  group: InspectedModelGroup,
  knownHashes: readonly string[],
  signal?: AbortSignal
) => {
  const hashes = await Promise.all(
    group.items.map(async (item) => {
      const file = await findModelGroupItemOnDisk(item);
      if (item.kind === "node-pack" || !item.alternateVersion)
        return file ? item.sha256 : null;
      const matched =
        file &&
        (await matchInstalledModelFile(item, file, signal, knownHashes));
      if (matched) return matched.sha256;
      if (group.usesRunningComfy && !group.missingItems.includes(item))
        return null;
      throw new Error(
        `SHA-256 verification failed for ${item.name}. Retry to repair.`
      );
    })
  );
  return hashes.filter((hash): hash is string => hash !== null);
};

export const inspectLocalModelGroups = async (
  settings: Pick<
    LibrarySettings,
    | "getLocalModelsRoot"
    | "getSelectedModelGroupVariants"
    | "getInstalledModelGroups"
    | "recordInstalledModelGroup"
  > &
    Partial<Pick<LibrarySettings, "getComfyEndpoint">> & {
      getScriptTextVariantOverride?: () => Promise<string | null>;
    },
  selectedModelGroupVariantsOverride?: SelectedModelGroupVariants
): Promise<{
  isGetStartedInstall: boolean;
  localModelsRoot: string | null;
  groups: InspectedModelGroup[];
}> => {
  const localModelsRoot = await settings.getLocalModelsRoot();
  const selectedModelGroupVariants =
    selectedModelGroupVariantsOverride ??
    (await settings.getSelectedModelGroupVariants());
  if (!selectedModelGroupVariantsOverride) {
    const override = await settings.getScriptTextVariantOverride?.();
    if (override) selectedModelGroupVariants["local-llm"] = override;
  }
  const isGetStartedInstall =
    localModelsRoot !== null &&
    (await stat(resolveStarterEnginePaths(localModelsRoot).engineMarker)
      .then((info) => info.isFile())
      .catch(() => false));
  const installedModelGroups = await settings.getInstalledModelGroups();
  const runningAvailability = settings.getComfyEndpoint
    ? await readRunningComfyAvailability(
        await settings.getComfyEndpoint(),
        selectedModelGroupVariants["local-llm"]
      )
    : null;
  const directoryListings = new Map<string, Promise<string[]>>();
  const groups = await Promise.all(
    LOCAL_MODEL_GROUP_IDS.map(async (groupId) => {
      const items = listModelGroupItems({
        groupId,
        selectedModelGroupVariants,
        localModelsRoot: localModelsRoot ?? ""
      });
      const presentItems = new Set<ModelGroupItem>();
      const verifiedHashes = new Map<ModelGroupItem, string | null>();
      const recordedItemSha256s = runningAvailability
        ? undefined
        : installedModelGroups[groupId];
      const sharedHashes =
        groupId === "minimal"
          ? installedModelGroups["local-llm"]
          : groupId === "local-llm"
            ? installedModelGroups.minimal
            : undefined;
      if (runningAvailability)
        for (const item of items) {
          if (runningAvailability(item, groupId)) presentItems.add(item);
        }
      else if (isGetStartedInstall)
        for (const item of items) {
          const file = await findModelGroupItemOnDisk(item, directoryListings);
          if (!file) continue;
          presentItems.add(item);
          if (item.kind === "model-file" && item.alternateVersion) {
            const matched = await matchInstalledModelFile(
              item,
              file,
              undefined,
              [...(recordedItemSha256s ?? []), ...(sharedHashes ?? [])]
            );
            verifiedHashes.set(item, matched?.sha256 ?? null);
          }
        }
      const resolved = resolveModelGroupInstallState({
        items,
        recordedItemSha256s: recordedItemSha256s && [
          ...recordedItemSha256s,
          ...(sharedHashes ?? [])
        ],
        wasInstalledBefore:
          installedModelGroups[groupId] !== undefined &&
          (isGetStartedInstall || !runningAvailability),
        verifiedHashes,
        presentItems
      });
      const isInspectingSavedModelGroupVariants =
        selectedModelGroupVariantsOverride === undefined;
      if (
        resolved.shouldRecordAsInstalled &&
        !runningAvailability &&
        isInspectingSavedModelGroupVariants
      )
        await settings.recordInstalledModelGroup(
          groupId,
          items.map((item) => verifiedHashes.get(item) ?? item.sha256)
        );
      return {
        groupId,
        state: resolved.state,
        items,
        usesRunningComfy: !!runningAvailability,
        missingItems: resolved.missingItems
      };
    })
  );
  return { isGetStartedInstall, localModelsRoot, groups };
};
