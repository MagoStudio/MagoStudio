import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { measureImageUrlSize } from "./utils/measureImageUrlSize";

export const useMeasuredImageSize = ({
  imageUrl,
  enabled
}: {
  imageUrl: string | undefined;
  enabled: boolean;
}) =>
  useQuery({
    queryKey: queryKeys.measuredImageSize.byUrl(imageUrl),
    queryFn: () => measureImageUrlSize(imageUrl ?? ""),
    enabled: enabled && Boolean(imageUrl),
    staleTime: Infinity,
    retry: false
  });
