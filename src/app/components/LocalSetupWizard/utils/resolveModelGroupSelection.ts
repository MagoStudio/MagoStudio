import {
  isModelGroupAlwaysInstalled,
  type LocalModelGroupId,
  type LocalModelGroupInstallState
} from "../../../../../desktop/shared/localModelGroups";

export const resolveModelGroupSelection = ({
  groupId,
  state,
  isIncludedInMinimal,
  userChoice
}: {
  groupId: LocalModelGroupId;
  state: LocalModelGroupInstallState;
  isIncludedInMinimal?: boolean;
  userChoice: boolean | undefined;
}): { isChecked: boolean; isLocked: boolean } => {
  const isLocked =
    isIncludedInMinimal === true ||
    isModelGroupAlwaysInstalled(groupId) ||
    state === "installed";
  if (isLocked) return { isChecked: true, isLocked };
  return { isChecked: userChoice ?? state === "partial", isLocked };
};
