import { useSelectedShot } from "@domains/shot/useSelectedShot";

import { extractFpsFromShot } from "./utils/extractFpsFromShot";

const DEFAULT_FPS = 24;

export function useFpsForShot() {
  const { data: shot } = useSelectedShot();
  return { fps: extractFpsFromShot(shot ?? null) ?? DEFAULT_FPS };
}
