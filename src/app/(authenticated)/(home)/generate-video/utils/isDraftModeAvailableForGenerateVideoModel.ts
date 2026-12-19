import { DraftRenderOptions } from "@domains/renders/types";

import { GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL } from "../constants";

import { GenerateVideoFormValues } from "./generateVideoFormSchema";

export const isDraftModeAvailableForGenerateVideoModel = (
  model: GenerateVideoFormValues["model"],
  draftRenderOptions: DraftRenderOptions | undefined
): boolean =>
  !!draftRenderOptions?.draft_engines.includes(
    GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[model].name
  );
