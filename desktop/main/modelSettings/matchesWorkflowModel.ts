import {
  findFilenameIgnoringCase,
  modelBasename
} from "../../shared/findFilenameIgnoringCase";
import type { ModelComponentDefinition } from "../../shared/modelSettings";

export const matchesWorkflowModel = (
  component: ModelComponentDefinition,
  value: unknown
) =>
  typeof value === "string" &&
  !!findFilenameIgnoringCase(
    [component.filename, ...(component.workflowFilenames ?? [])],
    modelBasename(value)
  );
