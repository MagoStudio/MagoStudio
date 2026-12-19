import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";

import { queryKeys } from "@/queryKeys";

import { postShortChatMessage } from "../api/postShortChatMessage";

const HTTP_CONFLICT = 409;

const isReplyAlreadyInFlightError = (error: unknown): boolean =>
  isAxiosError(error) && error.response?.status === HTTP_CONFLICT;

export const usePostShortChatMessage = (projectId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (shortChatMessage: {
      message: string;
      assetIds: string[];
    }) => {
      try {
        return await postShortChatMessage(projectId, shortChatMessage);
      } catch (error) {
        if (isReplyAlreadyInFlightError(error)) return null;
        throw error;
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.shorts.byProjectId(projectId)
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.shorts.chatByProjectId(projectId)
      });
    }
  });
};
