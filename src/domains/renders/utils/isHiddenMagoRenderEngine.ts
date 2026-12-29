import { VideoEngine } from "@models/video/types";
import { getVideoModelByEngine } from "@models/video/utils/getVideoModelByEngine";

export const isHiddenMagoRenderEngine = (
  engine: VideoEngine | string | undefined
): boolean => getVideoModelByEngine(engine)?.capabilities.isRetired === true;
