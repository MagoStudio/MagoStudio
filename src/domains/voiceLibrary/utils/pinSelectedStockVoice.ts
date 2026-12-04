import { StockVoice } from "@schemas/voiceLibrary";

/** The results the provider returned, with the selected voice on top when the current filters
 * leave it out — otherwise nothing looks selected while the voice is still the one in use. */
export const pinSelectedStockVoice = (
  stockVoices: StockVoice[],
  selectedStockVoice: StockVoice | null
): StockVoice[] => {
  if (!selectedStockVoice) return stockVoices;
  const isSelectedVoiceInResults = stockVoices.some(
    (stockVoice) => stockVoice.voice_id === selectedStockVoice.voice_id
  );
  return isSelectedVoiceInResults
    ? stockVoices
    : [selectedStockVoice, ...stockVoices];
};
