import { getProjectState } from "@domains/scriptProject/getProjectState";
import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

const SHORT_CAST_SHEET_GROUPS_POLL_INTERVAL_MS = 5000;

export const useShortCastSheetGroups = ({
  shortId,
  isAnyShortCastPictureBeingDrawn
}: {
  shortId: string | undefined;
  isAnyShortCastPictureBeingDrawn: boolean;
}) => {
  const { data: projectState } = useQuery({
    queryKey: queryKeys.projectState.byProjectId(shortId),
    queryFn: () => getProjectState(shortId ?? ""),
    enabled: shortId !== undefined,
    refetchInterval: isAnyShortCastPictureBeingDrawn
      ? SHORT_CAST_SHEET_GROUPS_POLL_INTERVAL_MS
      : false
  });
  return projectState?.keys ?? [];
};
