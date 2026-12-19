import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { fetchShortPromptDefaults } from "../api/fetchShortPromptDefaults";
import { localStoryPrompts } from "../localStories";

export const useShortPromptDefaults = ({
  isShortRenderSettingsIconShown,
  local = false
}: {
  isShortRenderSettingsIconShown: boolean;
  local?: boolean;
}) =>
  useQuery({
    queryKey: [...queryKeys.shorts.promptDefaults(), local],
    queryFn: local ? async () => localStoryPrompts : fetchShortPromptDefaults,
    enabled: isShortRenderSettingsIconShown,
    staleTime: Infinity,
    retry: 1
  });
