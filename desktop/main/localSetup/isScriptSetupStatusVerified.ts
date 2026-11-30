import type { ScriptSetupStatus } from "../../shared/contracts";

export const isScriptSetupStatusVerified = (setupStatus: ScriptSetupStatus) =>
  [
    ...setupStatus.nodes,
    ...setupStatus.models,
    ...setupStatus.optionalStepLoras,
    ...(setupStatus.legacySpeedups ?? []),
    ...setupStatus.vfxLoras,
    ...setupStatus.optional.flatMap((group) => group.requirements)
  ].every((requirement) => requirement.status !== "unknown");
