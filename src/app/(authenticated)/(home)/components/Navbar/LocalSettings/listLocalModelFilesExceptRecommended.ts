import {
  MINIMAX_H3_SPEEDUP_IDS,
  findMiniMaxH3Speedup
} from "../../../../../../../desktop/shared/minimaxH3Speedups";
import type {
  ModelFileChoice,
  RecommendedModelFile
} from "../../../../../../../desktop/shared/modelSettings";

export const listLocalModelFilesExceptRecommended = (
  choices: readonly ModelFileChoice[],
  recommendedFile: RecommendedModelFile
): ModelFileChoice[] => {
  const recommendedFilenameLowercase = recommendedFile.filename.toLowerCase();
  const files = choices.filter(
    (choice) => choice.filename.toLowerCase() !== recommendedFilenameLowercase
  );
  if (!findMiniMaxH3Speedup(recommendedFile.filename)) return files;

  const presetOrder = (file: ModelFileChoice) => {
    const preset = findMiniMaxH3Speedup(file.filename);
    return preset
      ? MINIMAX_H3_SPEEDUP_IDS.indexOf(preset)
      : MINIMAX_H3_SPEEDUP_IDS.length;
  };
  return files.sort((left, right) => presetOrder(left) - presetOrder(right));
};
