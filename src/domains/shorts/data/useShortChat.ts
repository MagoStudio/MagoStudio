import type { ShortChatMessage } from "@schemas/short";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { fetchShortChat } from "../api/fetchShortChat";
import { hasShortChatReplySettled } from "../utils/hasShortChatReplySettled";
import { resolveShortChatPollIntervalMs } from "../utils/resolveShortChatPollIntervalMs";

export const useShortChat = (
  projectId: string | undefined,
  { isShortPipelineRunning }: { isShortPipelineRunning: boolean }
) => {
  const queryClient = useQueryClient();
  const chatQueryKey = queryKeys.shorts.chatByProjectId(projectId);

  return useQuery({
    queryKey: chatQueryKey,
    queryFn: async () => {
      const previousMessages =
        queryClient.getQueryData<ShortChatMessage[]>(chatQueryKey);
      const nextMessages = await fetchShortChat(projectId!);
      if (hasShortChatReplySettled(previousMessages, nextMessages)) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.shorts.byProjectId(projectId)
        });
      }
      return nextMessages;
    },
    enabled: !!projectId,
    refetchInterval: (query) =>
      query.state.status === "error"
        ? false
        : resolveShortChatPollIntervalMs({
            messages: query.state.data,
            isShortPipelineRunning
          })
  });
};
