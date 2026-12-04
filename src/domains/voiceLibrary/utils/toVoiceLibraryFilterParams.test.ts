import { describe, expect, it } from "vitest";

import { toVoiceLibraryFilterParams } from "./toVoiceLibraryFilterParams";

describe("toVoiceLibraryFilterParams", () => {
  it("asks for every voice when no filter is chosen", () => {
    expect(
      toVoiceLibraryFilterParams({
        genderFilterKey: "all",
        ageFilterKey: "all"
      })
    ).toEqual({});
  });

  it("sends the gender as the provider's gender", () => {
    expect(
      toVoiceLibraryFilterParams({
        genderFilterKey: "female",
        ageFilterKey: "all"
      })
    ).toEqual({ gender: "female" });
  });

  it("sends the age as the provider's age", () => {
    expect(
      toVoiceLibraryFilterParams({
        genderFilterKey: "neutral",
        ageFilterKey: "middle_aged"
      })
    ).toEqual({ gender: "neutral", age: "middle_aged" });
  });

  it("sends the typed words as the search, trimmed", () => {
    expect(
      toVoiceLibraryFilterParams({
        genderFilterKey: "all",
        ageFilterKey: "all",
        searchText: "  raspy villain "
      })
    ).toEqual({ search: "raspy villain" });
  });

  it("sends the gender, age and search together", () => {
    expect(
      toVoiceLibraryFilterParams({
        genderFilterKey: "female",
        ageFilterKey: "old",
        searchText: " raspy "
      })
    ).toEqual({ gender: "female", age: "old", search: "raspy" });
  });
});
