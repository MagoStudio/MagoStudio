import { listReusableLibraryVoices } from "../utils/listReusableLibraryVoices";
import {
  ALL_VOICE_AGES_FILTER_KEY,
  ALL_VOICE_GENDERS_FILTER_KEY
} from "../utils/toVoiceLibraryFilterParams";

import { useVoiceLibrary } from "./useVoiceLibrary";

const REUSABLE_LIBRARY_VOICES_LANGUAGE_CODE = "en";

export const useReusableLibraryVoices = ({
  isEnabled = true
}: { isEnabled?: boolean } = {}) => {
  const voiceLibraryQuery = useVoiceLibrary({
    languageCode: REUSABLE_LIBRARY_VOICES_LANGUAGE_CODE,
    genderFilterKey: ALL_VOICE_GENDERS_FILTER_KEY,
    ageFilterKey: ALL_VOICE_AGES_FILTER_KEY,
    searchText: "",
    isEnabled
  });
  return {
    reusableLibraryVoices: listReusableLibraryVoices(
      voiceLibraryQuery.data?.mine ?? []
    ),
    areReusableLibraryVoicesLoading: voiceLibraryQuery.isPending,
    didReusableLibraryVoicesRequestFail: voiceLibraryQuery.isError
  };
};
