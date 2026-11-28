import type { ScriptSetupStatus } from "../../../../../desktop/shared/contracts";

const SLOW_RENDER_STEPS = 8;

export const isLocalShotsSetupReady = (
  setupStatus: Pick<ScriptSetupStatus, "ready" | "highQuality">,
  steps: number
) =>
  setupStatus.ready &&
  (steps !== SLOW_RENDER_STEPS ||
    setupStatus.highQuality.every((item) => item.status === "installed"));
