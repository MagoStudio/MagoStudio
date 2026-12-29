import { useQuery } from "@tanstack/react-query";
import { HttpStatusCode, isAxiosError } from "axios";

import { queryKeys } from "@/queryKeys";

import { fetchShortPromptDefaults } from "../api/fetchShortPromptDefaults";
import { localStoryPrompts } from "../localStories";

export const useShortPromptDefaults = ({
  enabled,
  local = false
}: {
  enabled: boolean;
  local?: boolean;
}) =>
  useQuery({
    queryKey: [...queryKeys.shorts.promptDefaults(), local],
    queryFn: local ? async () => localStoryPrompts : fetchShortPromptDefaults,
    enabled,
    staleTime: Infinity,
    retry: (failures, error) =>
      failures < 1 &&
      !(
        isAxiosError(error) &&
        error.response?.status === HttpStatusCode.Forbidden
      )
  });
