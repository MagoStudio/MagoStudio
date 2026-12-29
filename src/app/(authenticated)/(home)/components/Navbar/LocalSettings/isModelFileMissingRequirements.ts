import type { ModelFileChoice } from "../../../../../../../desktop/shared/modelSettings";

export const isModelFileMissingRequirements = (
  file: Pick<ModelFileChoice, "missingNodes" | "encoderBridgeAdapter">
) =>
  file.missingNodes.length > 0 ||
  file.encoderBridgeAdapter?.isInstalled === false;
