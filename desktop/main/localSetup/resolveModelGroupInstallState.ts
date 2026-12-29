import type { LocalModelGroupInstallState } from "../../shared/localModelGroups";

import type { ModelGroupItem } from "./listModelGroupItems";

export const resolveModelGroupInstallState = ({
  items,
  recordedItemSha256s,
  wasInstalledBefore = recordedItemSha256s !== undefined,
  verifiedHashes,
  presentItems
}: {
  items: ModelGroupItem[];
  recordedItemSha256s: string[] | undefined;
  wasInstalledBefore?: boolean;
  verifiedHashes?: ReadonlyMap<ModelGroupItem, string | null>;
  presentItems: Set<ModelGroupItem>;
}): {
  state: LocalModelGroupInstallState;
  missingItems: ModelGroupItem[];
  shouldRecordAsInstalled: boolean;
} => {
  const recorded = recordedItemSha256s && new Set(recordedItemSha256s);
  const missingItems = items.filter((item) => {
    if (!presentItems.has(item)) return true;
    const verifiedHash = verifiedHashes?.get(item);
    if (verifiedHash !== undefined) return verifiedHash === null;
    return recorded !== undefined && !recorded.has(item.sha256);
  });
  if (missingItems.length === 0)
    return {
      state: "installed",
      missingItems,
      shouldRecordAsInstalled: recorded === undefined
    };
  const hasAnyModelFileOnDisk = items.some(
    (item) => item.kind === "model-file" && presentItems.has(item)
  );
  return {
    state:
      wasInstalledBefore || hasAnyModelFileOnDisk ? "partial" : "not-installed",
    missingItems,
    shouldRecordAsInstalled: false
  };
};
