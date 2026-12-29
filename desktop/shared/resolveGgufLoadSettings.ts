import type { ModelPreferences, TextLoadSettings } from "./modelSettings";

export const resolveGgufLoadSettings = (
  preferences?: ModelPreferences
): TextLoadSettings => ({
  mode: preferences?.encoderDevice === "cpu" ? "cpu" : "auto",
  gpuLayers: 24,
  context: 32768,
  batch: 512,
  offloadCache: true,
  memoryMap: false,
  ...preferences?.text
});
