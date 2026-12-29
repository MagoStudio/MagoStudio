import { statfs } from "node:fs/promises";

import type { LocalModelGroupsStatus } from "../../shared/contracts";

import type { InspectedModelGroup } from "./inspectLocalModelGroups";
import { inspectLocalModelGroupsForInstall } from "./inspectLocalModelGroupsForInstall";

const missingBytesOf = (group: InspectedModelGroup) =>
  group.missingItems.reduce(
    (total, item) => total + (item.kind === "model-file" ? item.bytes : 0),
    0
  );

export const readLocalModelGroupsStatus = async (
  settings: Parameters<typeof inspectLocalModelGroupsForInstall>[0],
  readVideoMemoryBytes: () => Promise<number | null>
): Promise<LocalModelGroupsStatus> => {
  const { isGetStartedInstall, localModelsRoot, groups } =
    await inspectLocalModelGroupsForInstall(settings, readVideoMemoryBytes);
  const installRootFreeBytes = localModelsRoot
    ? await statfs(localModelsRoot)
        .then((space) => Number(space.bavail) * Number(space.bsize))
        .catch(() => null)
    : null;
  const minimal = groups.find((group) => group.groupId === "minimal");
  const minimalPaths = new Set(minimal?.items.map((item) => item.absolutePath));
  return {
    isGetStartedInstall,
    installRootFreeBytes,
    groups: groups.map((group) => {
      const included =
        group.groupId !== "minimal" &&
        group.items.length > 0 &&
        group.items.every((item) => minimalPaths.has(item.absolutePath)) &&
        group.missingItems.every((item) =>
          minimal?.missingItems.some(
            (shared) => shared.absolutePath === item.absolutePath
          )
        );
      return {
        groupId: group.groupId,
        state: group.state,
        missingBytes: included ? 0 : missingBytesOf(group),
        ...(included ? { isIncludedInMinimal: true } : {})
      };
    })
  };
};
