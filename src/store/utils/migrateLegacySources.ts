import { RenderSource } from "@domains/renders/types";
import { parseSourcesForFrontend } from "@domains/renders/utils/parseRenderDataForFrontend";
import { VideoSettings } from "@models/video/types";

export const migrateLegacySources = (
  values: VideoSettings,
  existing?: RenderSource[]
): RenderSource[] =>
  existing?.length
    ? existing
    : parseSourcesForFrontend({ render_settings: { magov2: values } });
