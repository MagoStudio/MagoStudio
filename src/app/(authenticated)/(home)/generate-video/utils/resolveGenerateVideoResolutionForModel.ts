import { listResolutionIdsSelectableForShotEngine } from "@domains/scriptProject/utils/listResolutionIdsSelectableForShotEngine";

import { GenerateVideoFormValues } from "./generateVideoFormSchema";

export const listGenerateVideoResolutions = (
  model: GenerateVideoFormValues["model"]
) =>
  model === "minimax_h3_local"
    ? (["480p", "720p", "1080p"] as const)
    : model === "minimax_h3_max"
      ? (["480p", "768p", "1080p"] as const)
      : listResolutionIdsSelectableForShotEngine(model);

export const resolveGenerateVideoResolutionForModel = ({
  model,
  resolution
}: Pick<
  GenerateVideoFormValues,
  "model" | "resolution"
>): GenerateVideoFormValues["resolution"] => {
  const selectableResolutionIds: readonly string[] =
    listGenerateVideoResolutions(model);
  return selectableResolutionIds.includes(resolution)
    ? resolution
    : model === "minimax_h3_max"
      ? "768p"
      : "720p";
};
