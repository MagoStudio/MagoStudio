import { TEXT_TO_VIDEO_PROJECT_TYPE } from "@domains/scriptProject/constants";

import { useSelectedProjectType } from "./useSelectedProjectType";

export const useIsSelectedProjectATextToVideoProject = (): boolean =>
  useSelectedProjectType() === TEXT_TO_VIDEO_PROJECT_TYPE;
