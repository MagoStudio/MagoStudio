import type { LocalSettingsModelsTab } from "@app/(authenticated)/(home)/components/Navbar/LocalSettings/LocalSettingsModelsTab";
import type { ComponentProps } from "react";

export const connectedModelsTabProps: ComponentProps<
  typeof LocalSettingsModelsTab
> = {
  isOpenedBecauseComfyIsNeeded: false,
  comfyEndpoint: "http://127.0.0.1:8188",
  onComfyEndpointChange: () => undefined,
  onComfyEndpointBlur: () => undefined,
  comfyConnectionReady: true,
  comfyConnectionHint: "",
  isSavedComfyEndpointUnavailable: false,
  onSetupMagoStudio: () => undefined,
  onBeforeOpenComfyLaunch: async () => true,
  textModelProvider: "local",
  cloudAvailable: true,
  onTextModelChange: () => undefined,
  textModelReady: true,
  textModelHint: ""
};
