import { PriceOption } from "@schemas/price";

export const isUnsafeEnabledForPlan = (
  planFeatures: PriceOption["features"] | undefined
): boolean => planFeatures?.unsafe === true;
