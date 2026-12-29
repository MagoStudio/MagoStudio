import {
  SequentialShotConfig,
  ShotGenerateResult,
  ShotGenerateResultSchema
} from "@schemas/scriptProject";

import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi } from "@/platform/localDesktop";

import {
  MINIMAX_H3_SPEEDUPS,
  savedSceneSpeedup
} from "../../../../desktop/shared/minimaxH3Speedups";
import {
  DEFAULT_LOCAL_H3_MODEL,
  DEFAULT_LOCAL_H3_TEXT_ENCODER,
  LOCAL_H3_MODEL_OPTIONS,
  LOCAL_H3_TEXT_ENCODER_OPTIONS,
  LocalH3Model,
  LocalH3TextEncoder,
  SCRIPT_PROJECT_RENDER_MODE
} from "../constants";
import { isLocalScriptProject } from "../projectOrigin";

export type GenerateProjectShotsRequest = {
  projectId: string;
  isDryRun: boolean;
  isScenePreview?: boolean;
  outputSize?: [number, number];
  videoSettings?: Record<string, unknown>;
  sequenceIds?: number[];
  timelineIds?: string[];
  sequential?: {
    default?: SequentialShotConfig;
    shots?: Record<string, Partial<SequentialShotConfig>>;
  };
};

export const postGenerateProjectShots = async (
  request: GenerateProjectShotsRequest
): Promise<ShotGenerateResult> => {
  if (await isLocalScriptProject(request.projectId)) {
    if (request.isScenePreview)
      throw new Error("Scene previews require a cloud project");
    const useLegacyH3Workflow =
      request.videoSettings?.local_h3_legacy_workflow === true;
    const speedup = savedSceneSpeedup(request.videoSettings);
    const requestedTextEncoder = request.videoSettings?.local_h3_text_encoder;
    const localH3TextEncoder: LocalH3TextEncoder =
      LOCAL_H3_TEXT_ENCODER_OPTIONS.includes(
        requestedTextEncoder as LocalH3TextEncoder
      )
        ? (requestedTextEncoder as LocalH3TextEncoder)
        : DEFAULT_LOCAL_H3_TEXT_ENCODER;
    const requestedModel = request.videoSettings?.local_h3_model;
    const localH3Model: LocalH3Model = LOCAL_H3_MODEL_OPTIONS.includes(
      requestedModel as LocalH3Model
    )
      ? (requestedModel as LocalH3Model)
      : DEFAULT_LOCAL_H3_MODEL;
    return ShotGenerateResultSchema.parse(
      await getLocalDesktopApi().scriptProjects.generateShots({
        ...request,
        videoSettings: {
          ...request.videoSettings,
          ...(speedup
            ? {
                local_h3_speedup: speedup,
                local_h3_steps: MINIMAX_H3_SPEEDUPS[speedup].steps
              }
            : {}),
          local_h3_legacy_workflow: useLegacyH3Workflow,
          local_h3_text_encoder: localH3TextEncoder,
          local_h3_model: localH3Model
        }
      })
    );
  }
  const response = await backendApiClient.post(
    `/projects/${request.projectId}/shots/generate`,
    {
      ...(request.outputSize ? { output_size: request.outputSize } : {}),
      video_settings: {
        ...request.videoSettings,
        render_mode: SCRIPT_PROJECT_RENDER_MODE
      },
      ...(request.sequenceIds ? { sequence_ids: request.sequenceIds } : {}),
      ...(request.timelineIds ? { timeline_ids: request.timelineIds } : {}),
      ...(request.sequential ? { sequential: request.sequential } : {}),
      ...(request.isScenePreview ? { preview: true } : {}),
      dry_run: request.isDryRun
    },
    { shouldFailWhenOffline: true }
  );
  return ShotGenerateResultSchema.parse(response.data);
};
