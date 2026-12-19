import { SHOT_RENDER_ENGINES, ShotRenderEngine } from "../constants";

export const isShotRenderEngine = (value: unknown): value is ShotRenderEngine =>
  typeof value === "string" &&
  SHOT_RENDER_ENGINES.includes(value as ShotRenderEngine);
