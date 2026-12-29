import type { ModelPreferences } from "./modelSettings";

export const defaultModelPreferences = (variant: string): ModelPreferences => ({
  variant,
  bindings: {},
  encoderDevice: "default",
  tiledDecode: false
});
