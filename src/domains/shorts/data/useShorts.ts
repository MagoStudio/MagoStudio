import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { fetchShorts } from "../api/fetchShorts";

export const useShorts = () =>
  useQuery({
    queryKey: queryKeys.shorts.list(),
    queryFn: fetchShorts
  });
