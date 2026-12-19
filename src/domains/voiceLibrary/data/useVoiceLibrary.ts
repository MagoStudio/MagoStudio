import { MINUTE } from "@constants";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { getVoiceLibrary } from "../api/getVoiceLibrary";
import { toVoiceLibraryFilterParams } from "../utils/toVoiceLibraryFilterParams";

const VOICE_LIBRARY_STALE_TIME_MINUTES = 10;

export const useVoiceLibrary = ({
  languageCode,
  genderFilterKey,
  ageFilterKey,
  searchText,
  isEnabled = true
}: {
  languageCode: string;
  genderFilterKey: string;
  ageFilterKey: string;
  searchText: string;
  isEnabled?: boolean;
}) => {
  const filterParams = toVoiceLibraryFilterParams({
    genderFilterKey,
    ageFilterKey,
    searchText
  });
  return useQuery({
    queryKey: queryKeys.voiceLibrary.byFilters(languageCode, filterParams),
    queryFn: () => getVoiceLibrary({ languageCode, filterParams }),
    enabled: isEnabled,
    placeholderData: keepPreviousData,
    staleTime: VOICE_LIBRARY_STALE_TIME_MINUTES * MINUTE
  });
};
