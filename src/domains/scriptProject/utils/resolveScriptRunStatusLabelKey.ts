import { ToolName } from "@schemas/plan";

const SCRIPT_RUN_STATUS_LABEL_KEY_BY_TOOL_NAME: Partial<
  Record<ToolName, string>
> = {
  poll_script_casting: "script_project.script_run_status.planning.label",
  materialise_project_state: "script_project.script_run_status.creating.label"
};

const READING_SCRIPT_STATUS_LABEL_KEY =
  "script_project.script_run_status.reading.label";

export const resolveScriptRunStatusLabelKey = (
  currentStepToolName: ToolName | null
): string =>
  (currentStepToolName &&
    SCRIPT_RUN_STATUS_LABEL_KEY_BY_TOOL_NAME[currentStepToolName]) ??
  READING_SCRIPT_STATUS_LABEL_KEY;
