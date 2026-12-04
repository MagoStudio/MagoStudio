import { ShotGenerateResult } from "@schemas/scriptProject";

export const resolveShotRunPlanIds = (result: ShotGenerateResult): string[] => [
  ...(result.plan_id ? [result.plan_id] : []),
  ...result.revoiced.flatMap((entry) => (entry.plan_id ? [entry.plan_id] : []))
];
