import { activeHotkeyAtom } from "@store/atoms";
import { useAtomValue } from "jotai";
import { useHotkeys } from "react-hotkeys-hook";

import { useHandleFrameNavigation } from "./useHandleFrameNavigation";

export const useFrameKeyboardNavigation = () => {
  const handleFrameNavigation = useHandleFrameNavigation();
  const activeScope = useAtomValue(activeHotkeyAtom);

  const areHotkeysEnabled = ["projectView", "Img2ImgView"].includes(
    activeScope
  );

  useHotkeys(
    "left",
    () => handleFrameNavigation("left"),
    {
      preventDefault: true,
      enableOnFormTags: false,
      enabled: areHotkeysEnabled
    },
    [handleFrameNavigation, activeScope]
  );

  useHotkeys(
    "right",
    () => handleFrameNavigation("right"),
    {
      preventDefault: true,
      enableOnFormTags: false,
      enabled: areHotkeysEnabled
    },
    [handleFrameNavigation, activeScope]
  );

  return handleFrameNavigation;
};
