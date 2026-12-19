import { useIsTeamMember } from "@hooks/userLocalStorage";
import { useQuery } from "@tanstack/react-query";

import { isCloudAccountActive } from "@/platform/cloudAccount";
import { queryKeys } from "@/queryKeys";

import { fetchDraftRenderOptions } from "../api/fetchDraftRenderOptions";

export const useDraftRenderOptions = () => {
  const team = useIsTeamMember();
  return useQuery({
    enabled: team && isCloudAccountActive(),
    queryKey: queryKeys.draftRenderOptions.all,
    queryFn: fetchDraftRenderOptions,
    staleTime: Infinity,
    refetchOnWindowFocus: false
  });
};
