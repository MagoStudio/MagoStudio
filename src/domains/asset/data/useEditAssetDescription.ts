import { isSameQueryKey } from "@domains/scriptProject/utils/isSameQueryKey";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import {
  EditAssetDescriptionRequest,
  putAssetDescription
} from "../api/putAssetDescription";

export const useEditAssetDescription = (
  projectId: string | null | undefined,
  options?: {
    onError?: (error: unknown) => void;
  }
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: EditAssetDescriptionRequest) =>
      putAssetDescription(request),
    // Settles only once the project state (which carries the description) has refetched: the
    // editor clears its draft on success, and reopening it before then would show the old
    // caption. Only that exact query is awaited, so a slow estimate under the same prefix
    // (sheetsDryRun, shotsDryRun) cannot keep the editor disabled.
    onSuccess: () => {
      const projectStateQueryKey =
        queryKeys.projectState.byProjectId(projectId);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.projectState.all,
        predicate: (query) =>
          !isSameQueryKey(query.queryKey, projectStateQueryKey)
      });
      return queryClient.invalidateQueries({
        queryKey: projectStateQueryKey,
        exact: true
      });
    },
    onError: options?.onError
  });
};
