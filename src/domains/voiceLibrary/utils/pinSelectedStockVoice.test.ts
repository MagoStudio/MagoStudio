import { StockVoice } from "@schemas/voiceLibrary";
import { describe, expect, it } from "vitest";

import { pinSelectedStockVoice } from "./pinSelectedStockVoice";

const rachel: StockVoice = { voice_id: "rachel", name: "Rachel", tags: [] };
const villain: StockVoice = { voice_id: "villain", name: "Villain", tags: [] };

describe("pinSelectedStockVoice", () => {
  it("leaves the results alone when nothing is selected", () => {
    expect(pinSelectedStockVoice([villain], null)).toEqual([villain]);
  });

  it("leaves the results alone when they include the selected voice", () => {
    expect(pinSelectedStockVoice([villain, rachel], rachel)).toEqual([
      villain,
      rachel
    ]);
  });

  it("puts the selected voice on top when the filters leave it out", () => {
    expect(pinSelectedStockVoice([villain], rachel)).toEqual([rachel, villain]);
  });

  it("shows the selected voice even when nothing matches", () => {
    expect(pinSelectedStockVoice([], rachel)).toEqual([rachel]);
  });
});
