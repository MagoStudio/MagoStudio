import { useTranslation } from "react-i18next";

export const ModelOperationMessage = ({ message }: { message: string }) => {
  const { t } = useTranslation();
  switch (message) {
    case "GGUF_EXPECTED":
      return t("modelSettings.probe.ggufExpected");
    case "GGUF_SHAPE_MISMATCH":
      return t("modelSettings.probe.ggufShapeMismatch");
    case "TEXT_MODEL_COMPATIBLE":
      return t("modelSettings.probe.textModelCompatible");
    case "SAFETENSORS_EXPECTED":
      return t("modelSettings.probe.safetensorsExpected");
    case "TEXT_MODEL_SHAPE_MISMATCH":
      return t("modelSettings.probe.textModelShapeMismatch");
    case "GGUF_LOAD_PASSED":
      return t("modelSettings.probe.ggufLoadPassed");
    default:
      return message;
  }
};
