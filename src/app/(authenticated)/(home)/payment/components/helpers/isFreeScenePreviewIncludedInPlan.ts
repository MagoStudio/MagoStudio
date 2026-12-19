import { PriceOption } from "@schemas/price";

export const isFreeScenePreviewIncludedInPlan = (
  planFeatures: PriceOption["features"] | undefined
): boolean => planFeatures?.free_scene_preview === true;
