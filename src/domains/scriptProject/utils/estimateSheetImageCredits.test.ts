import { describe, expect, it } from "vitest";

import { buildOutputSize } from "./buildOutputSize";
import { estimateSheetImageCredits } from "./estimateSheetImageCredits";

const LARGEST_SCRIPT_PROJECT_SIZE = buildOutputSize("16:9", "1080p");
const SMALLEST_SCRIPT_PROJECT_SIZE = buildOutputSize("1:1", "768p");

describe("estimateSheetImageCredits", () => {
  it("prices wide environments at the panorama rate even with a free default model", () => {
    expect(
      estimateSheetImageCredits(
        "gpt_image_2_5_azure_t2i",
        SMALLEST_SCRIPT_PROJECT_SIZE,
        true
      )
    ).toBe(60);
    expect(
      estimateSheetImageCredits(
        "nanobanana_2_t2i",
        LARGEST_SCRIPT_PROJECT_SIZE,
        true
      )
    ).toBe(60);
  });
  it("prices every model, so switching the dropdown never blanks the estimate", () => {
    for (const renderModel of [
      "gpt_image_2_6_t2i",
      "seedream_5_pro_t2i",
      "nanobanana_2_t2i"
    ] as const) {
      expect(
        estimateSheetImageCredits(renderModel, LARGEST_SCRIPT_PROJECT_SIZE)
      ).toBeGreaterThan(0);
    }
  });

  it("quotes zero for Azure sheets at every project size", () => {
    for (const size of [
      SMALLEST_SCRIPT_PROJECT_SIZE,
      LARGEST_SCRIPT_PROJECT_SIZE
    ])
      expect(estimateSheetImageCredits("gpt_image_2_5_azure_t2i", size)).toBe(
        0
      );
  });

  describe("gpt_image_2_6_t2i", () => {
    it.each([
      [[1088, 1928]],
      [[1024, 1024]],
      [[1448, 1448]],
      [LARGEST_SCRIPT_PROJECT_SIZE],
      [SMALLEST_SCRIPT_PROJECT_SIZE]
    ] as [[number, number]][])(
      "charges a flat 190 at %o, since the backend always renders 2 MP",
      (outputSize) => {
        expect(estimateSheetImageCredits("gpt_image_2_6_t2i", outputSize)).toBe(
          190
        );
      }
    );
  });

  describe("seedream_5_pro_t2i", () => {
    it("bills the low tier at or below a 1536x1536 area", () => {
      expect(
        estimateSheetImageCredits("seedream_5_pro_t2i", [1536, 1536])
      ).toBe(60);
    });

    it("bills the high tier above it", () => {
      expect(
        estimateSheetImageCredits("seedream_5_pro_t2i", [1544, 1536])
      ).toBe(120);
    });

    it("stays on the low tier for every size a script project can produce", () => {
      expect(
        estimateSheetImageCredits(
          "seedream_5_pro_t2i",
          LARGEST_SCRIPT_PROJECT_SIZE
        )
      ).toBe(60);
    });
  });

  describe("nanobanana_2_t2i", () => {
    it("snaps the long edge to the closest size class, not the enclosing one", () => {
      expect(estimateSheetImageCredits("nanobanana_2_t2i", [1080, 1920])).toBe(
        183
      );
      expect(estimateSheetImageCredits("nanobanana_2_t2i", [1440, 1080])).toBe(
        122
      );
    });

    it("prices a small square at the half-K class", () => {
      expect(
        estimateSheetImageCredits(
          "nanobanana_2_t2i",
          SMALLEST_SCRIPT_PROJECT_SIZE
        )
      ).toBe(92);
    });

    it("tops out at the 4K class", () => {
      expect(estimateSheetImageCredits("nanobanana_2_t2i", [8000, 4500])).toBe(
        243
      );
    });
  });
});
