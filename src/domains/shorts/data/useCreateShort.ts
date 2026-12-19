import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { postShort } from "../api/postShort";

export const useCreateShort = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postShort,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.shorts.list() });
    }
  });
};
