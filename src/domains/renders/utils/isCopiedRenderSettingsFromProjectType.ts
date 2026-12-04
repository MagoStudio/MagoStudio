import {
  TEXT_TO_VIDEO_PROJECT_ENGINES,
  TEXT_TO_VIDEO_PROJECT_TYPE,
  TIMELINE_PROJECT_TYPE
} from "@domains/scriptProject/constants";
import { ProjectType, ProjectTypeSchema } from "@schemas/scriptProject";

const isTextToVideoProjectEngine = (engine: unknown): boolean =>
  TEXT_TO_VIDEO_PROJECT_ENGINES.some(
    (textToVideoProjectEngine) => textToVideoProjectEngine === engine
  );

const resolveProjectTypeOfCopiedRenderSettings = (
  copiedRenderSettings: unknown
): ProjectType | undefined => {
  const isReadableCopiedRenderSettings =
    typeof copiedRenderSettings === "object" &&
    copiedRenderSettings !== null &&
    !Array.isArray(copiedRenderSettings);
  if (!isReadableCopiedRenderSettings) return undefined;

  const { projectType: stampedProjectType, mago_engine: copiedEngine } =
    copiedRenderSettings as { projectType?: unknown; mago_engine?: unknown };

  if (stampedProjectType !== undefined) {
    const parsedStampedProjectType =
      ProjectTypeSchema.unwrap().safeParse(stampedProjectType);
    return parsedStampedProjectType.success
      ? parsedStampedProjectType.data
      : undefined;
  }

  return isTextToVideoProjectEngine(copiedEngine)
    ? TEXT_TO_VIDEO_PROJECT_TYPE
    : TIMELINE_PROJECT_TYPE;
};

export const isCopiedRenderSettingsFromProjectType = (
  copiedRenderSettings: unknown,
  projectType: ProjectType
): boolean =>
  resolveProjectTypeOfCopiedRenderSettings(copiedRenderSettings) ===
  projectType;
