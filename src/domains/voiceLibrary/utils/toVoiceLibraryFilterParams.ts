export const ALL_VOICE_GENDERS_FILTER_KEY = "all";
export const ALL_VOICE_AGES_FILTER_KEY = "all";

export const VOICE_LIBRARY_GENDERS = ["male", "female", "neutral"] as const;
export const VOICE_LIBRARY_AGES = ["young", "middle_aged", "old"] as const;

export type VoiceLibraryFilterParams = {
  gender?: string;
  age?: string;
  search?: string;
};

export const toVoiceLibraryFilterParams = ({
  genderFilterKey,
  ageFilterKey,
  searchText = ""
}: {
  genderFilterKey: string;
  ageFilterKey: string;
  searchText?: string;
}): VoiceLibraryFilterParams => {
  const search = searchText.trim();
  return {
    ...(genderFilterKey !== ALL_VOICE_GENDERS_FILTER_KEY && {
      gender: genderFilterKey
    }),
    ...(ageFilterKey !== ALL_VOICE_AGES_FILTER_KEY && { age: ageFilterKey }),
    ...(search && { search })
  };
};
